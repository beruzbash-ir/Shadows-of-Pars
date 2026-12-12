import { HERO_ARROW_TIP_DIST, heroBowOrigin, puppetReady } from './puppetHero';
import { getAchievementDef } from './achievements';
import { getAncientRelicById } from './ancientRelics';
import { soundEngine } from './audio';
import {
  CHARACTERS,
  CROSSROADS_BY_LEVEL,
  DEFAULT_TRUST,
  DIALOGUE_NODES,
  ENDINGS,
  NPC_PLACEMENTS,
  SIDE_QUESTS,
  buildReactiveDialogueNode,
  resolveEnding,
} from './characters';
import { GY, H, LEVELS, W, evalPendulumPose, getGroundYAt, getWalkableSurfaceNear, hasWalkableGroundAt } from './levels';
import type { LevelArtAvoidZone } from './levelArt';
import { KHAN_TILE_BLUEPRINTS, ensureAllPanoramasLoaded, prefetchPanoramaCluster } from './panoramas';
import { GameRenderer } from './renderer';
import { canUnlockSkill, computeSkillBonuses, getSkillById, getTotalSpentSkillXp } from './skills';
import {
  ABILITY_NAMES,
  BOSS_DIALOGUES,
  LEVEL_STORY_BEATS,
  REGIONS,
  STONES_OF_LORE,
} from './story';
import { getPuzzleForLevel } from './puzzles';
import {
  buildLocalizedReactiveDialogueNode,
  getLanguage,
  getLocalizedAbilityName,
  getLocalizedAchievement,
  getLocalizedBossDialogue,
  getLocalizedBowTier,
  getLocalizedBreakableWallLabel,
  getLocalizedCharacter,
  getLocalizedColumnOpensWay,
  getLocalizedCombatGateTitle,
  getLocalizedDialogueNode,
  getLocalizedEnding,
  getLocalizedHeroUpgradeNote,
  getLocalizedIntroBeats,
  getLocalizedLevelName,
  getLocalizedLevelStoryBeats,
  getLocalizedLevelSub,
  getLocalizedMaceTier,
  getLocalizedPuzzle,
  getLocalizedQuiverTier,
  getLocalizedRegion,
  getLocalizedRelic,
  getLocalizedSecretHint,
  getLocalizedShardName,
  getLocalizedSideQuest,
  getLocalizedSkillNode,
  getLocalizedStageUpgradeDef,
  getLocalizedStele,
  getLocalizedTrialEvent,
  getLocalizedWeaponTier,
  setLanguage,
} from '../i18n';
import type {
  AbilityKey,
  AchievementUnlockEvent,
  AncientRelicDef,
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
  DebrisMaterial,
  DialogueChoice,
  DialogueSession,
  DialogueState,
  EndingId,
  EnemyEntity,
  EnemyType,
  FacialMood,
  FlameWheelTrap,
  FountainCutsceneState,
  GameMode,
  GamePhase,
  GameSettings,
  GroundBladeTrap,
  HudSnapshot,
  LadderDef,
  LightningHazard,
  MetaProgress,
  NearbyInteraction,
  NpcWorldState,
  ParallaxSceneState,
  Particle,
  PendingStageClear,
  PipeDef,
  PlayerState,
  PuzzleGateState,
  QualityPresetId,
  QuestRelicWorldState,
  QuestStatus,
  QuiverWorldState,
  ReactiveDamageElement,
  ReactivePropKind,
  ReactivePropState,
  RopeRuntimeState,
  SaveGameSummary,
  SecretChestWorldState,
  ShockwaveVfx,
  SideQuestDef,
  SimurghWaveVfx,
  SpeakerRole,
  StageUpgradeKey,
  SteleEntry,
  StoryBeamVfx,
  StoryChoiceRecord,
  SwordStyleId,
  TimeAttackHudState,
  TorchLightDef,
  TrialEventKind,
  TrialEventState,
  TrialZone,
  WallDartLauncher,
  WallFlameTrap,
  WorldLightOrbState,
} from './types';
import {
  DEFAULT_STAGE_UPGRADES,
  STAGE_UPGRADE_DEFS,
  getEffectiveDashCooldown,
  getSimurghPowerMultiplier,
  getStageUpgradeNextCost,
  normalizeStageUpgrades,
} from './upgrades';
import {
  ANCIENT_SHARDS,
  BOW_TIERS,
  MACE_TIERS,
  MAX_HERO_LEVEL,
  QUIVER_TIERS,
  WEAPON_TIERS,
  getBowTierByLevel,
  getEffectiveWeaponConfig,
  getHeroLevelBonuses,
  getMaceTierByLevel,
  getQuiverTierByLevel,
  getTierByLevel,
  getXpForNextLevel,
} from './weapons';
import { WeatherSystem } from './weather';

export const PRESETS: Record<Exclude<QualityPresetId, 'custom'>, Partial<GameSettings>> = {
  low: {
    res: '0.75',
    refl: 0,
    light: 0,
    bloom: 0,
    grade: 0,
    grain: 0,
    vig: 0,
    fog: 0,
    shake: 1,
    parts: '0.5',
    postProcess: 0,
    bloomIntensity: 0,
    chromaticIntensity: 0,
    grainIntensity: 0,
  },
  med: {
    res: '1',
    refl: 0,
    light: 1,
    bloom: 1,
    grade: 1,
    grain: 0,
    vig: 1,
    fog: 1,
    shake: 1,
    parts: '1',
    postProcess: 1,
    bloomIntensity: 0.55,
    chromaticIntensity: 0.15,
    grainIntensity: 0,
  },
  high: {
    res: 'auto',
    refl: 1,
    light: 1,
    bloom: 1,
    grade: 1,
    grain: 1,
    vig: 1,
    fog: 1,
    shake: 1,
    parts: '1',
    postProcess: 1,
    bloomIntensity: 0.85,
    chromaticIntensity: 0.35,
    grainIntensity: 0.5,
  },
  ultra: {
    res: '2',
    refl: 1,
    light: 1,
    bloom: 1,
    grade: 1,
    grain: 1,
    vig: 1,
    fog: 1,
    shake: 1,
    parts: '1.5',
    postProcess: 1,
    bloomIntensity: 1.0,
    chromaticIntensity: 0.45,
    grainIntensity: 0.65,
  },
};

const SETTINGS_KEY = 'shp-settings-v3';
const META_KEY = 'shp-world-progress-v2';
const RUN_SAVE_KEY = 'shp-run-save-v1';

interface PersistedRunSnapshot {
  lv: number;
  x: number;
  y?: number;
  hp?: number;
  ab: Partial<Record<AbilityKey, number>>;
  ar: number;
  en: number;
  wp: number;
  used: number;
  ch: number[];
  wf: number[];
  dr: number[];
  md: number[];
  sv: number[];
  bw?: string[];
  cc?: string[];
  qv?: number[];
  savedAt: number;
}

function createDefaultSettings(): GameSettings {
  return {
    q: 'high',
    res: 'auto',
    refl: 1,
    light: 1,
    bloom: 1,
    grade: 1,
    grain: 1,
    vig: 1,
    fog: 1,
    shake: 1,
    parts: '1',
    postProcess: 1,
    bloomIntensity: 0.85,
    chromaticIntensity: 0.35,
    grainIntensity: 0.5,
    intro: 1,
    music: 1,
    sfx: 1,
    musicVol: 1,
    sfxVol: 1,
    narr: 1,
    narrMode: 'offline',
    narrSpeed: 1.15,
    offlineDefaultApplied: true,
    fastNarrDefaultApplied: true,
    once: 0,
    fps: 0,
    touchMode: 'auto',
    weather: 1,
    hudHealthOpacity: 1,
    hudHealthPos: 'top-left',
    hudBowOpacity: 1,
    hudBowPos: 'top-left',
    musicSource: 'auto',
    difficulty: 'beginner',
    lang: getLanguage(),
  };
}

function createDefaultMeta(): MetaProgress {
  return {
    maxLV: 0,
    abilities: { dash: 1 },
    discoveredSteles: [],
    achievements: [],
    trust: { ...DEFAULT_TRUST },
    questStatus: {},
    questProgress: {},
    activeBlessings: [],
    completedDialogues: [],
    storyFlags: [],
    choiceHistory: [],
    alignment: { honor: 0, wisdom: 0, fury: 0 },
    achievedEnding: null,
    shards: 0,
    collectedShardIds: [],
    collectedSecretRelics: [],
    weaponTier: 0,
    maceTier: 0,
    bowTier: 0,
    quiverTier: 0,
    equippedSwordStyle: 'iron',
    xp: 0,
    skillXp: 0,
    score: 0,
    unlockedSkills: [],
    heroLevel: 1,
    solvedPuzzles: [],
    completedLevels: [],
    timeAttackBestMs: {},
    lightOrbs: 0,
    collectedOrbIds: [],
    stageUpgrades: { ...DEFAULT_STAGE_UPGRADES },
    fountainHpBonus: 0,
    claimedFountains: [],
    spokenOnceKeys: [],
    stats: {
      totalKills: 0,
      bestNoHitKills: 0,
      totalParries: 0,
      brokenWalls: 0,
      bestCombo: 0,
    },
  };
}

export class ShadowsGameEngine {
  private canvas: HTMLCanvasElement;
  private renderer: GameRenderer;
  private rafId = 0;
  private lastTime = 0;
  private acc = 0;

  private Q: GameSettings = createDefaultSettings();
  private META: MetaProgress = createDefaultMeta();

  private discoveredSet = new Set<string>();
  private paused = false;
  private fpsCount = 0;
  private fpsTime = 0;

  // World & Player State
  private LV = 0;
  private LEN = 8000;
  private S: number[][] = [];
  private spikes: number[][] = [];
  private cps: number[] = [];
  private E: EnemyEntity[] = [];
  private P!: PlayerState;
  private hist: Array<{ x: number; y: number; vx: number; vy: number; hp: number; f: number }> = [];
  private farr = 100;
  private phase: GamePhase = 'start';
  private cp = 0;
  private keys: Record<string, number> = {};
  private pr: Record<string, number> = {};
  private alive = 0;
  private total = 0;
  private inv = 0;
  private tick = 0;
  private lock = 0;
  private cam = 0;
  private prevCam = 0;
  private prevStepCamX = 0;
  private prevStepCamY = 0;
  private camVelX = 0;
  private camSmoothVelX = 0;
  private camY = 0;
  private camAnchorX = 72;
  private camAnchorY = GY;
  private camLookAheadX = 66;
  private camSmoothVx = 0;
  private camSmoothVy = 0;
  private zoom = 1;
  private zoomTarget = 1;
  private shk = 0;
  private shkX = 0;
  private shkY = 0;
  private shkPhase = 0;
  private combatTensionTimer = 0;
  private hs = 0;
  private Pt: Particle[] = [];
  private ptPool: Particle[] = [];
  private gh: Array<{ x: number; y: number; a: number }> = [];
  private frameMsAvg = 16.67;
  private adaptivePerfScale = 1;
  private readonly isCoarseViewport =
    typeof window !== 'undefined' &&
    (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));
  private tr: Array<{ x: number; y: number }> = [];
  private perfectDashAwarded = false;
  private ban = 0;
  private Rk: Array<{
    x: number;
    y: number;
    vy: number;
    t: number;
    d?: number;
    kind?: 'rock' | 'ice' | 'eruption' | 'void_rift';
  }> = [];
  private WV: Array<{ x: number; d: number; l?: number; spd?: number; kind?: 'earth' | 'frost' | 'fire' | 'void' }> = [];
  private AR: Array<{ x: number; y: number; vx: number; vy: number; l: number; h: Set<EnemyEntity>; hp?: Set<string> }> = [];
  private EA: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    hm?: number;
    l: number;
    kind?: 'arrow' | 'venom' | 'void_orb' | 'wall_dart' | 'seismic';
    grav?: number;
    reflected?: number;
  }> = [];
  private Orb: Array<{ x: number; y: number; vx: number; vy: number; v: number; l: number; d?: number }> = [];
  private CH: Array<{ x: number; k: string; o: number; y?: number }> = [];
  private Fx: Array<{ x: number; y: number; s: string; l: number; col?: string }> = [];
  private AB: Array<{ x: number; y: number; k: AbilityKey; t?: number }> = [];
  private DR: Array<{ s: number[]; tx: number; ty: number; o: number }> = [];
  private bnT = 0;
  private bnS = '';
  private WF: Array<{ x: number; y?: number; u: number }> = [];
  private SV: Array<{ x: number; on: number }> = [];
  private SVD: PersistedRunSnapshot | null = null;
  private pendRes = 0;

  // Story & Intro State
  private introT = 0;
  private introTimeSec = 0;
  private introBeatIdx = 0;
  private introBeatWallStart = 0;
  private introBeatMaxProgress = 0;
  private introSeen = false;
  private introF = 0;
  private introSaid: Record<string, number> = {};
  private introCued: Record<string, number> = {};
  private storyStage = -1;
  private storyMilestones: Record<string, number> = {};
  private lowHpWarn = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private streakNoHitKills = 0;
  private tookDamageThisLevel = false;
  private tookDamageInBossFight = false;

  // Companions, Side Quests, Branching Dialogue & Story VFX
  private npcs: NpcWorldState[] = [];
  private relics: QuestRelicWorldState[] = [];
  private worldShards: AncientShardWorldState[] = [];
  private secretChests: SecretChestWorldState[] = [];
  private activeSecretRelic: AncientRelicDef | null = null;
  private secretProximity = 0;
  private secretHintLabel: string | null = null;
  private breakableWalls: BreakableWallState[] = [];
  private debris: DebrisChunk[] = [];
  private debrisPool: DebrisChunk[] = [];
  private collapsibleColumns: CollapsibleColumnState[] = [];
  private ropes: RopeRuntimeState[] = [];
  private pipes: PipeDef[] = [];
  private ladders: LadderDef[] = [];
  private quivers: QuiverWorldState[] = [];
  private combatGates: CombatGateState[] = [];
  private activeFountainCutscene: FountainCutsceneState | null = null;
  private puzzleGate: PuzzleGateState | null = null;
  private activePuzzleLevel: number | null = null;
  private puzzleSuppression = false;
  private wallFlames: WallFlameTrap[] = [];
  private flameWheels: FlameWheelTrap[] = [];
  private groundBlades: GroundBladeTrap[] = [];
  private crumblingPlatforms: CrumblingPlatformState[] = [];
  private wallDarts: WallDartLauncher[] = [];
  private reactiveProps: ReactivePropState[] = [];
  private weather = new WeatherSystem();
  private trialEvent: TrialEventState = this.createTrialEventForLevel(0);
  private bossVictory: BossVictoryCinematic | null = null;
  private renderTick = 0;
  private shockwaves: ShockwaveVfx[] = [];
  private storyBeams: StoryBeamVfx[] = [];
  private worldLightOrbs: WorldLightOrbState[] = [];
  private simurghWaves: SimurghWaveVfx[] = [];
  private lightningHazards: LightningHazard[] = [];
  private torches: TorchLightDef[] = [];
  private pendingStageClear: PendingStageClear | null = null;
  private transitionRunner: ((commit: () => void, label?: string) => void) | null = null;
  private customHero: CustomHeroProfile | null = null;
  private dialogueState: DialogueState = 'IDLE';
  private nextDialogueSeqId = 1;
  private activeDialogue: DialogueSession | null = null;
  private nearbyInteraction: NearbyInteraction | null = null;
  private joyTimer = 0;
  private rewinding = false;
  private lastSafePos: { x: number; y: number; lv: number } = { x: 60, y: GY, lv: 0 };
  private prevValidPos: { x: number; y: number; lv: number } = { x: 60, y: GY, lv: 0 };
  private stuckFrames = 0;
  private stuckCheckX = 0;
  private stuckCheckY = 0;
  private debugHitboxes = false;
  private compactHud = false;
  private hudTopInset = 0;
  private debugSnapCount = 0;
  private debugLastSnapTick = -999;
  private debugLastSnapFrom: { x: number; y: number } | undefined;
  private debugLastSnapTo: { x: number; y: number } | undefined;
  private debugLastSnapReason: string | undefined;
  private dropThroughTicks = 0;
  private dropThroughMaxY = -Infinity;
  private passThroughTicks = 0;
  private passThroughKind: 'up' | 'down' = 'down';
  private bowAiming = false;
  private bowAimAngle = 0;
  private bowLastShotAngle = 0;
  private bowPitchOffset = 0;
  private bowUsingCursor = false;
  private bowPendingRelease = false;
  private bowAimWorldX = 0;
  private bowAimWorldY = 0;
  private mouseScreenX = W * 0.65;
  private mouseScreenY = H * 0.45;

  // Survival Arena State
  private gameMode: GameMode = 'campaign';
  private arenaWave = 1;
  private arenaScore = 0;
  private arenaKills = 0;
  private arenaMaxCombo = 0;
  private arenaStartBiome = 0;
  private arenaBiomeIdx = 0;
  private arenaWaveState: 'combat' | 'intermission' | 'boss' = 'combat';
  private arenaWaveTimer = 0;
  private arenaElapsedTicks = 0;
  private arenaKhansCleared = 0;
  private arenaWaveTookDamage = false;

  // Time Attack State
  private timeAttackLevel = 0;
  private timeAttackTicks = 0;
  private timeAttackDeaths = 0;
  private timeAttackKills = 0;
  private timeAttackFinished = false;
  private timeAttackIsNewRecord = false;
  private timeAttackCheckpointX = 60;

  // Listeners
  private hudListeners = new Set<(hud: HudSnapshot) => void>();
  private metaListeners = new Set<(meta: MetaProgress) => void>();
  private fpsListeners = new Set<(fpsText: string) => void>();
  private pauseListeners = new Set<(paused: boolean) => void>();
  private achievementListeners = new Set<(ev: AchievementUnlockEvent) => void>();
  private adGateListeners = new Set<() => void>();

  // Skill passive state counters (per-run / per-level)
  private swordVampKills = 0;
  private parryHealCounter = 0;
  private secondWindUsed = false;

  private keyDownHandler: (e: KeyboardEvent) => void;
  private keyUpHandler: (e: KeyboardEvent) => void;
  private resizeHandler: () => void;
  private blurHandler: () => void;
  private resizeObserver: ResizeObserver | null = null;
  private pointerDownHandler: (e: PointerEvent) => void;
  private pointerMoveHandler: (e: PointerEvent) => void;
  private pointerUpHandler: (e: PointerEvent) => void;
  private wheelHandler: (e: WheelEvent) => void;
  private contextMenuHandler: (e: MouseEvent) => void;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new GameRenderer(canvas);

    this.loadPersisted();
    soundEngine.bindSettings(this.Q);

    this.resetPlayer();
    this.renderer.fit(this.Q);

    const km: Record<string, string> = {
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      ArrowDown: 'down',
      KeyS: 'down',
      ControlLeft: 'drop',
      ControlRight: 'drop',
      ArrowUp: 'jump',
      KeyW: 'jump',
      Space: 'jump',
      KeyJ: 'atk',
      KeyZ: 'atk',
      KeyK: 'par',
      KeyX: 'par',
      ShiftLeft: 'dash',
      ShiftRight: 'dash',
      KeyL: 'dash',
      KeyQ: 'sur',
      KeyC: 'sur',
      KeyI: 'bow',
      KeyG: 'wpn',
      KeyO: 'wpn',
      Tab: 'wpn',
      KeyR: 'rw',
      KeyE: 'interact',
      KeyF: 'interact',
    };
    const ev: Record<string, number> = {
      jump: 1,
      down: 1,
      drop: 1,
      atk: 1,
      dash: 1,
      par: 1,
      bow: 1,
      interact: 1,
      sur: 1,
      wpn: 1,
    };

    this.keyDownHandler = (e: KeyboardEvent) => {
      if (this.activePuzzleLevel !== null) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
      if (e.code === 'F3' || e.code === 'Backquote') {
        e.preventDefault();
        this.toggleDebugHitboxes();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (this.activeDialogue) {
          if (!this.activeDialogue.node.isCrossroad) {
            this.closeDialogue();
          }
          return;
        }
        this.togglePause();
        return;
      }
      if (this.activeDialogue && !e.repeat) {
        const idxMap: Record<string, number> = {
          Digit1: 0,
          Numpad1: 0,
          Digit2: 1,
          Numpad2: 1,
          Digit3: 2,
          Numpad3: 2,
          Digit4: 3,
          Numpad4: 3,
        };
        const cIdx = idxMap[e.code];
        if (typeof cIdx === 'number' && this.activeDialogue.node.choices[cIdx]) {
          e.preventDefault();
          this.chooseDialogueOption(this.activeDialogue.node.choices[cIdx]);
          return;
        }
      }
      if (this.paused || this.activeDialogue) return;
      if (e.code === 'Equal' || e.code === 'NumpadAdd') {
        e.preventDefault();
        this.zoomIn();
        return;
      }
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
        e.preventDefault();
        this.zoomOut();
        return;
      }
      if (e.code === 'Digit0' || e.code === 'Numpad0') {
        e.preventDefault();
        this.resetZoom();
        return;
      }
      if (this.phase !== 'play') {
        if (this.phase === 'over' && this.gameMode === 'arena') return;
        if (this.phase === 'win' && this.gameMode === 'timeattack') return;
        if (this.phase === 'over') {
          if (!e.repeat && Date.now() > this.lock) {
            this.requestAdGate();
          }
          return;
        }
        if (!e.repeat && Date.now() > this.lock) {
          this.begin();
        }
        return;
      }
      if (e.code === 'Digit1' && this.P.wp !== 0) {
        e.preventDefault();
        this.pr.wpn = 1;
        return;
      }
      if (e.code === 'Digit2' && this.P.wp !== 1) {
        e.preventDefault();
        this.pr.wpn = 1;
        return;
      }
      if (e.ctrlKey && e.code !== 'ControlLeft' && e.code !== 'ControlRight') return;
      const k = km[e.code];
      if (!k) return;
      if (k !== 'drop') e.preventDefault();
      if (!e.repeat && k === 'bow') {
        e.preventDefault();
        this.beginBowAim(false);
        this.keys.bow = 1;
        return;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.keys.up = 1;
        if (!e.repeat) this.pr.up = 1;
      }
      if (e.code === 'Space') {
        this.keys.space = 1;
        if (!e.repeat) this.pr.space = 1;
      }
      if (this.bowAiming && (e.code === 'ArrowUp' || e.code === 'KeyW')) {
        e.preventDefault();
        this.bowUsingCursor = false;
        this.keys.aimUp = 1;
        return;
      }
      if (!e.repeat && ev[k]) this.pr[k] = 1;
      this.keys[k] = 1;
    };

    this.keyUpHandler = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.keys.aimUp = 0;
        this.keys.up = 0;
      }
      if (e.code === 'Space') {
        this.keys.space = 0;
      }
      const k = km[e.code];
      if (k === 'bow') {
        this.keys.bow = 0;
        this.releaseBowAim();
        return;
      }
      if (k) this.keys[k] = 0;
    };

    this.resizeHandler = () => this.renderer.fit(this.Q);
    this.blurHandler = () => {
      this.keys = {};
      this.bowAiming = false;
      this.bowPendingRelease = false;
    };

    this.pointerMoveHandler = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const vw = this.renderer.getViewWidth();
      const vh = this.renderer.getViewHeight();
      const padX = this.renderer.getPadX();
      const padY = this.renderer.getPadY();
      this.mouseScreenX = Math.max(-padX, Math.min(W + padX, ((e.clientX - rect.left) / rect.width) * vw - padX));
      this.mouseScreenY = Math.max(-padY, Math.min(H + padY, ((e.clientY - rect.top) / rect.height) * vh - padY));
      this.bowUsingCursor = true;
    };

    this.pointerDownHandler = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const vw = this.renderer.getViewWidth();
        const vh = this.renderer.getViewHeight();
        const padX = this.renderer.getPadX();
        const padY = this.renderer.getPadY();
        this.mouseScreenX = Math.max(-padX, Math.min(W + padX, ((e.clientX - rect.left) / rect.width) * vw - padX));
        this.mouseScreenY = Math.max(-padY, Math.min(H + padY, ((e.clientY - rect.top) / rect.height) * vh - padY));
      }
      if (this.paused || this.activeDialogue || this.activePuzzleLevel !== null) return;
      if (this.phase !== 'play') {
        if (this.phase === 'over' && this.gameMode === 'arena') return;
        if (this.phase === 'win' && this.gameMode === 'timeattack') return;
        if (this.phase === 'over') {
          if (Date.now() > this.lock) this.requestAdGate();
          return;
        }
        if (Date.now() > this.lock) this.begin();
        return;
      }
      if (e.button === 0) this.pr.atk = 1;
      else if (e.button === 2) this.pr.par = 1;
      else if (e.button === 1) {
        e.preventDefault();
        this.bowUsingCursor = true;
        this.beginBowAim(true);
      }
    };

    this.pointerUpHandler = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (e.button === 1) {
        this.releaseBowAim();
      }
    };

    this.wheelHandler = (e: WheelEvent) => {
      if (this.paused || this.activeDialogue || this.activePuzzleLevel !== null) return;
      e.preventDefault();
      if (e.deltaY < 0) this.setZoom(this.zoomTarget + 0.1);
      else if (e.deltaY > 0) this.setZoom(this.zoomTarget - 0.1);
    };

    this.contextMenuHandler = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    window.addEventListener('resize', this.resizeHandler);
    window.addEventListener('blur', this.blurHandler);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.renderer.fit(this.Q));
      this.resizeObserver.observe(this.canvas);
    }
    this.canvas.addEventListener('pointerdown', this.pointerDownHandler);
    this.canvas.addEventListener('pointermove', this.pointerMoveHandler);
    window.addEventListener('pointerup', this.pointerUpHandler);
    this.canvas.addEventListener('wheel', this.wheelHandler, { passive: false });
    this.canvas.addEventListener('contextmenu', this.contextMenuHandler);

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private loadPersisted(): void {
    const isMobileEnv =
      this.isCoarseViewport ||
      (typeof window !== 'undefined' &&
        Math.min(window.innerWidth || 9999, window.innerHeight || 9999) <= 560);
    let parsedQ: Partial<GameSettings> | null = null;
    try {
      const rawQ = localStorage.getItem(SETTINGS_KEY);
      if (rawQ) {
        parsedQ = JSON.parse(rawQ) as Partial<GameSettings>;
        Object.assign(this.Q, parsedQ);
        if (!parsedQ.offlineDefaultApplied) {
          this.Q.narrMode = 'offline';
          this.Q.offlineDefaultApplied = true;
          this.saveSettings();
        }
        if (!parsedQ.fastNarrDefaultApplied) {
          if (this.Q.narrSpeed === undefined || this.Q.narrSpeed === 1) {
            this.Q.narrSpeed = 1.15;
          }
          this.Q.fastNarrDefaultApplied = true;
          this.saveSettings();
        }
        if (parsedQ.lang === 'en' || parsedQ.lang === 'fa') {
          setLanguage(parsedQ.lang);
        }
      }
    } catch {
      // ignore
    }
    if (isMobileEnv && !parsedQ?.mobilePerfApplied) {
      this.Q.refl = 0;
      this.Q.grade = 0;
      this.Q.grain = 0;
      this.Q.grainIntensity = 0;
      this.Q.chromaticIntensity = 0;
      this.Q.bloom = 1;
      this.Q.bloomIntensity = 0.48;
      this.Q.fog = 1;
      this.Q.parts = '0.65';
      this.Q.mobilePerfApplied = true;
      this.saveSettings();
    }
    this.Q.lang = getLanguage();
    try {
      const rawM = localStorage.getItem(META_KEY);
      if (rawM) {
        const parsed = JSON.parse(rawM) as Partial<MetaProgress>;
        const legacySeedXp =
          Math.max(0, parsed.xp ?? 0) + Math.max(0, (parsed.heroLevel ?? 1) - 1) * 100;
        this.META = {
          maxLV: parsed.maxLV ?? 0,
          abilities: { dash: 1, ...(parsed.abilities ?? {}) },
          discoveredSteles: parsed.discoveredSteles ?? [],
          achievements: parsed.achievements ?? [],
          trust: { ...DEFAULT_TRUST, ...(parsed.trust ?? {}) },
          questStatus: parsed.questStatus ?? {},
          questProgress: parsed.questProgress ?? {},
          activeBlessings: parsed.activeBlessings ?? [],
          completedDialogues: parsed.completedDialogues ?? [],
          storyFlags: Array.isArray(parsed.storyFlags)
            ? parsed.storyFlags.filter((f): f is string => typeof f === 'string')
            : [],
          choiceHistory: Array.isArray(parsed.choiceHistory) ? parsed.choiceHistory : [],
          alignment: {
            honor: parsed.alignment?.honor ?? 0,
            wisdom: parsed.alignment?.wisdom ?? 0,
            fury: parsed.alignment?.fury ?? 0,
          },
          achievedEnding: parsed.achievedEnding ?? null,
          shards: parsed.shards ?? 0,
          collectedShardIds: parsed.collectedShardIds ?? [],
          collectedSecretRelics: parsed.collectedSecretRelics ?? [],
          weaponTier: parsed.weaponTier ?? 0,
          maceTier: parsed.maceTier ?? 0,
          bowTier: parsed.bowTier ?? 0,
          quiverTier: Math.max(0, Math.min(QUIVER_TIERS.length - 1, parsed.quiverTier ?? 0)),
          equippedSwordStyle: parsed.equippedSwordStyle ?? 'iron',
          xp: Math.max(0, parsed.xp ?? 0),
          skillXp: typeof parsed.skillXp === 'number' ? Math.max(0, parsed.skillXp) : legacySeedXp,
          score: Math.max(0, parsed.score ?? 0),
          unlockedSkills: parsed.unlockedSkills ?? [],
          heroLevel: Math.max(1, Math.min(MAX_HERO_LEVEL, parsed.heroLevel ?? 1)),
          solvedPuzzles: parsed.solvedPuzzles ?? [],
          completedLevels: (() => {
            const set = new Set<number>(
              Array.isArray(parsed.completedLevels)
                ? parsed.completedLevels.filter((v) => typeof v === 'number' && v >= 0 && v < LEVELS.length)
                : []
            );
            const maxReach = Math.max(0, Math.min(LEVELS.length - 1, parsed.maxLV ?? 0));
            for (let k = 0; k < maxReach; k++) set.add(k);
            if (parsed.achievedEnding) set.add(LEVELS.length - 1);
            return Array.from(set).sort((a, b) => a - b);
          })(),
          timeAttackBestMs: (() => {
            const out: Record<number, number> = {};
            if (parsed.timeAttackBestMs && typeof parsed.timeAttackBestMs === 'object') {
              for (const [k, v] of Object.entries(parsed.timeAttackBestMs)) {
                const idx = Number(k);
                if (
                  Number.isInteger(idx) &&
                  idx >= 0 &&
                  idx < LEVELS.length &&
                  typeof v === 'number' &&
                  Number.isFinite(v) &&
                  v >= 1000
                ) {
                  out[idx] = Math.round(v);
                }
              }
            }
            return out;
          })(),
          lightOrbs: Math.max(0, parsed.lightOrbs ?? 0),
          collectedOrbIds: Array.isArray(parsed.collectedOrbIds) ? parsed.collectedOrbIds : [],
          stageUpgrades: normalizeStageUpgrades(parsed.stageUpgrades),
          fountainHpBonus: Math.max(0, Math.min(7, parsed.fountainHpBonus ?? 0)),
          claimedFountains: Array.isArray(parsed.claimedFountains)
            ? parsed.claimedFountains.filter((f): f is string => typeof f === 'string')
            : [],
          spokenOnceKeys: Array.isArray(parsed.spokenOnceKeys)
            ? parsed.spokenOnceKeys.filter((k): k is string => typeof k === 'string')
            : [],
          stats: {
            totalKills: parsed.stats?.totalKills ?? 0,
            bestNoHitKills: parsed.stats?.bestNoHitKills ?? 0,
            totalParries: parsed.stats?.totalParries ?? 0,
            brokenWalls: parsed.stats?.brokenWalls ?? 0,
            bestCombo: parsed.stats?.bestCombo ?? 0,
          },
        };
      }
    } catch {
      // ignore
    }
    this.discoveredSet = new Set(this.META.discoveredSteles);
    try {
      const rawSave = localStorage.getItem(RUN_SAVE_KEY);
      if (rawSave) {
        this.SVD = JSON.parse(rawSave) as PersistedRunSnapshot;
      }
    } catch {
      // ignore
    }
    prefetchPanoramaCluster(this.SVD?.lv ?? 0);
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.Q));
    } catch {
      // ignore
    }
  }

  private saveMeta(): void {
    this.META.discoveredSteles = Array.from(this.discoveredSet);
    try {
      localStorage.setItem(META_KEY, JSON.stringify(this.META));
    } catch {
      // ignore
    }
    this.metaListeners.forEach((fn) => fn(this.getMeta()));
  }

  public getSettings(): GameSettings {
    return { ...this.Q };
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    Object.assign(this.Q, patch);
    if (patch.lang !== undefined) {
      setLanguage(patch.lang);
      const lang = getLanguage();
      this.Q.lang = lang;
      this.nearbyInteraction = null;
      this.secretHintLabel = null;
      this.combatGates = this.combatGates.map((g, idx) => ({
        ...g,
        title: getLocalizedCombatGateTitle(this.LV, g.id, idx, LEVELS[this.LV]?.combatGates?.[idx]?.title || g.title, lang),
      }));
      if (this.puzzleGate) {
        const lPuz = getLocalizedPuzzle(getPuzzleForLevel(this.LV), lang);
        this.puzzleGate = {
          ...this.puzzleGate,
          title: lPuz.title,
          difficultyLabel: lPuz.difficultyLabel,
        };
      }
      if (this.trialEvent) {
        const rawEv = this.createTrialEventForLevel(this.LV);
        this.trialEvent.title = rawEv.title;
        if (this.trialEvent.kind === 'lut_sandstorm' && this.trialEvent.phase !== 'idle') {
          this.trialEvent.hint =
            lang === 'en'
              ? this.trialEvent.windDir === 1
                ? 'Sandstorm sweeping West to East! Arrows and rightward lunges accelerate; dash against the gale'
                : 'Sandstorm sweeping East to West! Arrows and leftward lunges accelerate; dash against the gale'
              : this.trialEvent.windDir === 1
                ? 'طوفان شن از غرب به شرق! تیرها و یورش به راست شتاب می‌گیرند؛ در برابر باد دَش بزن'
                : 'طوفان شن از شرق به غرب! تیرها و یورش به چپ شتاب می‌گیرند؛ در برابر باد دَش بزن';
        } else {
          this.trialEvent.hint = rawEv.hint;
        }
      }
      this.worldShards = this.worldShards.map((s) => {
        const base = ANCIENT_SHARDS.find((b) => b.id === s.id);
        return {
          ...s,
          name: getLocalizedShardName(s.id, base?.name || s.name, lang),
        };
      });
      this.refreshWorldRelics();
      this.emitHud();
    }
    soundEngine.bindSettings(this.Q);
    if (patch.parts !== undefined) {
      this.weather.setDensity(this.Q.parts);
    }
    this.saveSettings();
    this.renderer.fit(this.Q);
  }

  public applyQualityPreset(preset: QualityPresetId): void {
    this.Q.q = preset;
    if (preset !== 'custom' && PRESETS[preset]) {
      Object.assign(this.Q, PRESETS[preset]);
    }
    soundEngine.bindSettings(this.Q);
    this.weather.setDensity(this.Q.parts);
    this.saveSettings();
    this.renderer.fit(this.Q);
  }

  public getSaveSummary(): SaveGameSummary {
    const lang = this.Q.lang ?? getLanguage();
    const snap = this.SVD;
    const lv = snap ? Math.max(0, Math.min(LEVELS.length - 1, snap.lv)) : this.LV;
    const levelDef = LEVELS[lv] ?? LEVELS[0];
    const progressPct = snap
      ? Math.max(0, Math.min(100, Math.round((snap.x / Math.max(1, levelDef.len)) * 100)))
      : 0;
    return {
      exists: Boolean(snap),
      levelIndex: lv,
      levelName: getLocalizedLevelName(lv, levelDef.name, lang),
      progressPct,
      savedAt: snap?.savedAt ?? null,
      shards: this.META.shards,
      weaponTier: this.META.weaponTier,
      heroLevel: this.META.heroLevel,
    };
  }

  public saveManualGame(): { ok: boolean; levelName: string; savedAt: number } {
    const lang = this.Q.lang ?? getLanguage();
    this.saveAt(this.P?.x ?? 60, true);
    this.saveMeta();
    soundEngine.sfx('pickup');
    this.bnT = 160;
    this.bnS = lang === 'en' ? 'Game saved successfully' : 'بازی با موفقیت ذخیره شد';
    this.emitHud();
    return {
      ok: true,
      levelName: getLocalizedLevelName(this.LV, LEVELS[this.LV]?.name ?? '', lang),
      savedAt: this.SVD?.savedAt ?? Date.now(),
    };
  }

  public loadManualGame(): { ok: boolean; levelName: string } {
    const lang = this.Q.lang ?? getLanguage();
    if (!this.SVD) {
      try {
        const raw = localStorage.getItem(RUN_SAVE_KEY);
        if (raw) this.SVD = JSON.parse(raw) as PersistedRunSnapshot;
      } catch {
        // ignore
      }
    }
    if (!this.SVD) {
      return { ok: false, levelName: '' };
    }
    soundEngine.initAudio();
    soundEngine.musicOn();
    this.setPaused(false);
    this.respawnFromSave(true);
    soundEngine.musicMode('game');
    soundEngine.sfx('stele');
    return {
      ok: true,
      levelName: getLocalizedLevelName(this.LV, LEVELS[this.LV]?.name ?? '', lang),
    };
  }

  public resetEntireGame(options?: { resetSettings?: boolean }): void {
    try {
      localStorage.removeItem(RUN_SAVE_KEY);
      localStorage.removeItem(META_KEY);
      if (options?.resetSettings) {
        localStorage.removeItem(SETTINGS_KEY);
      }
    } catch {
      // ignore
    }

    if (options?.resetSettings) {
      this.Q = createDefaultSettings();
      soundEngine.bindSettings(this.Q);
      this.weather.setDensity(this.Q.parts);
      this.saveSettings();
      this.renderer.fit(this.Q);
    }

    this.SVD = null;
    this.pendRes = 0;
    this.introSeen = false;
    this.introT = 0;
    this.introF = 0;
    this.introSaid = {};
    this.storyStage = -1;
    this.storyMilestones = {};
    this.activeDialogue = null;
    this.dialogueState = 'IDLE';
    this.nearbyInteraction = null;
    this.activePuzzleLevel = null;
    this.puzzleSuppression = false;
    this.combatGates = [];
    this.activeFountainCutscene = null;
    this.bossVictory = null;
    this.pendingStageClear = null;
    this.zoom = 1;
    this.zoomTarget = 1;

    this.META = createDefaultMeta();
    this.discoveredSet = new Set();
    this.saveMeta();

    this.LV = 0;
    this.cam = 0;
    this.prevCam = 0;
    this.prevStepCamX = 0;
    this.prevStepCamY = 0;
    this.camVelX = 0;
    this.camSmoothVelX = 0;
    this.resetPlayer();
    this.loadLevel(0, true);
    this.P.x = 60;
    this.P.y = getGroundYAt(this.S, this.P.x + this.P.w * 0.5);
    this.snapCameraToPlayer();

    this.phase = 'start';
    this.setPaused(false);
    soundEngine.resetNarration();
    soundEngine.musicMode('');
    soundEngine.sfx('bell');
    this.emitHud();
  }

  public getMeta(): MetaProgress {
    return {
      maxLV: this.META.maxLV,
      abilities: { ...this.META.abilities },
      discoveredSteles: Array.from(this.discoveredSet),
      achievements: [...this.META.achievements],
      trust: { ...this.META.trust },
      questStatus: { ...this.META.questStatus },
      questProgress: { ...this.META.questProgress },
      activeBlessings: [...this.META.activeBlessings],
      completedDialogues: [...this.META.completedDialogues],
      storyFlags: [...(this.META.storyFlags ?? [])],
      choiceHistory: [...(this.META.choiceHistory ?? [])],
      alignment: { ...this.META.alignment },
      achievedEnding: this.META.achievedEnding,
      shards: this.META.shards,
      collectedShardIds: [...this.META.collectedShardIds],
      collectedSecretRelics: [...(this.META.collectedSecretRelics ?? [])],
      weaponTier: this.META.weaponTier,
      maceTier: this.META.maceTier,
      bowTier: this.META.bowTier,
      quiverTier: this.META.quiverTier ?? 0,
      equippedSwordStyle: this.META.equippedSwordStyle,
      xp: this.META.xp,
      skillXp: this.META.skillXp,
      score: this.META.score ?? 0,
      unlockedSkills: [...this.META.unlockedSkills],
      heroLevel: this.META.heroLevel,
      solvedPuzzles: [...(this.META.solvedPuzzles ?? [])],
      completedLevels: this.getCompletedLevels(),
      timeAttackBestMs: { ...(this.META.timeAttackBestMs ?? {}) },
      lightOrbs: this.META.lightOrbs ?? 0,
      collectedOrbIds: [...(this.META.collectedOrbIds ?? [])],
      stageUpgrades: normalizeStageUpgrades(this.META.stageUpgrades),
      fountainHpBonus: this.META.fountainHpBonus ?? 0,
      claimedFountains: [...(this.META.claimedFountains ?? [])],
      spokenOnceKeys: [...(this.META.spokenOnceKeys ?? [])],
      stats: {
        totalKills: this.META.stats?.totalKills ?? 0,
        bestNoHitKills: this.META.stats?.bestNoHitKills ?? 0,
        totalParries: this.META.stats?.totalParries ?? 0,
        brokenWalls: this.META.stats?.brokenWalls ?? 0,
        bestCombo: this.META.stats?.bestCombo ?? 0,
      },
    };
  }

  private sayOnce(
    onceKey: string,
    text: string,
    speaker: SpeakerRole,
    priority = false,
    opts?: { targetDurationMs?: number }
  ): void {
    if (!this.META.spokenOnceKeys) this.META.spokenOnceKeys = [];
    if (this.META.spokenOnceKeys.includes(onceKey)) return;
    this.META.spokenOnceKeys.push(onceKey);
    this.saveMeta();
    soundEngine.say(text, speaker, priority, opts);
  }

  public getCompletedLevels(): number[] {
    const set = new Set<number>(
      (this.META.completedLevels ?? []).filter((v) => v >= 0 && v < LEVELS.length)
    );
    for (let k = 0; k < Math.min(this.META.maxLV, LEVELS.length); k++) {
      set.add(k);
    }
    if (this.META.achievedEnding) {
      set.add(LEVELS.length - 1);
    }
    return Array.from(set).sort((a, b) => a - b);
  }

  public isLevelCompleted(levelIndex: number): boolean {
    if (levelIndex < 0 || levelIndex >= LEVELS.length) return false;
    return this.getCompletedLevels().includes(levelIndex);
  }

  private markLevelCompleted(levelIndex: number): void {
    if (levelIndex < 0 || levelIndex >= LEVELS.length) return;
    const set = new Set<number>(this.getCompletedLevels());
    set.add(levelIndex);
    this.META.completedLevels = Array.from(set).sort((a, b) => a - b);
    this.saveMeta();
  }

  private hasBlessing(id: string): boolean {
    return this.META.activeBlessings.includes(id);
  }

  private isAdv(): boolean {
    return this.Q.difficulty === 'advanced';
  }

  private getSkillBonuses() {
    return computeSkillBonuses(this.META.unlockedSkills);
  }

  private getMaxHp(): number {
    return 5 + Math.max(0, Math.min(7, this.META.fountainHpBonus ?? 0));
  }

  private getMaxArrows(): number {
    const quiverCfg = getQuiverTierByLevel(this.META.quiverTier ?? 0);
    const sb = this.getSkillBonuses();
    return quiverCfg.maxArrows + sb.bowExtraCap;
  }

  public completeFountainCutscene(): void {
    if (!this.activeFountainCutscene) return;
    const lang = this.Q.lang ?? getLanguage();
    const cs = this.activeFountainCutscene;
    this.activeFountainCutscene = null;
    soundEngine.sfx('surge');
    this.joyTimer = 110;
    if (this.P) {
      this.sp(this.P.x + 12, this.P.y - 34, 46, '#7fe8ff', 8, 42, -0.02, 1);
      this.Fx.push({
        x: this.P.x + 12,
        y: this.P.y - 98,
        s:
          lang === 'en'
            ? cs.healedHp > 0
              ? `+${cs.healedHp} HP · +${cs.energyGain} Energy (Fountain of Life)`
              : `+${cs.energyGain} Energy (Fountain of Life)`
            : cs.healedHp > 0
              ? `+${cs.healedHp} جان · +${cs.energyGain} نیرو (چشمه حیات)`
              : `+${cs.energyGain} نیرو (چشمه حیات)`,
        l: 110,
        col: '#7fe8ff',
      });
    }
    this.emitHud();
  }

  public buyStageUpgrade(key: StageUpgradeKey): boolean {
    const lang = this.Q.lang ?? getLanguage();
    const upgrades = normalizeStageUpgrades(this.META.stageUpgrades);
    const rank = upgrades[key];
    const cost = getStageUpgradeNextCost(key, rank);
    const orbs = this.META.lightOrbs ?? 0;
    if (cost === null || orbs < cost) return false;

    const def = STAGE_UPGRADE_DEFS.find((d) => d.key === key);
    const lDef = def ? getLocalizedStageUpgradeDef(def, lang) : undefined;
    this.META.lightOrbs = orbs - cost;
    this.META.stageUpgrades = {
      ...upgrades,
      [key]: rank + 1,
    };
    if (key === 'health' && this.P) {
      this.P.hp = Math.min(this.getMaxHp(), this.P.hp + 1);
    }
    this.saveMeta();
    soundEngine.sfx('orb');
    this.joyTimer = 110;
    if (this.P) {
      this.spawnShockwave(this.P.x + 12, this.P.y - 34, 150, '#ffe27a', 30, 4);
      if (lDef) {
        this.Fx.push({
          x: this.P.x + 12,
          y: this.P.y - 76,
          s: lang === 'en' ? `✦ ${lDef.title} upgraded` : `✦ ${lDef.title} ارتقا یافت`,
          l: 64,
          col: '#ffe27a',
        });
      }
    }
    this.emitHud();
    return true;
  }

  public proceedToNextStage(): void {
    if (!this.pendingStageClear) return;
    const nextLv = this.pendingStageClear.nextLevel;
    const lang = this.Q.lang ?? getLanguage();
    const nextRegion = REGIONS[nextLv];
    const label = nextRegion ? getLocalizedRegion(nextRegion, lang).name : undefined;
    const commit = () => {
      if (!this.pendingStageClear) return;
      this.pendingStageClear = null;
      this.setPaused(false);
      this.enterNextLevel();
    };
    if (this.transitionRunner) {
      this.transitionRunner(commit, label);
    } else {
      commit();
    }
  }

  private grantXp(amount: number, worldX?: number, worldY?: number): void {
    if (amount <= 0) return;
    const lang = this.Q.lang ?? getLanguage();
    const scaled = Math.max(1, Math.round(amount * (this.isAdv() ? 1.25 : 1)));
    this.META.skillXp += scaled;
    const prevLevel = this.META.heroLevel;
    const prevMaxHp = this.getMaxHp();
    if (prevLevel >= MAX_HERO_LEVEL) {
      this.META.xp = 0;
      if (typeof worldX === 'number' && typeof worldY === 'number') {
        this.Fx.push({
          x: worldX,
          y: worldY,
          s: lang === 'en' ? `+${scaled} Skill XP` : `+${scaled} امتیاز مهارت`,
          l: 38,
          col: '#9ceeff',
        });
      }
      this.saveMeta();
      this.emitHud();
      return;
    }

    this.META.xp += scaled;
    if (typeof worldX === 'number' && typeof worldY === 'number') {
      this.Fx.push({
        x: worldX,
        y: worldY,
        s: lang === 'en' ? `+${scaled} XP` : `+${scaled} تجربه`,
        l: 38,
        col: '#9ceeff',
      });
    }

    let leveledUp = false;
    while (this.META.heroLevel < MAX_HERO_LEVEL) {
      const needed = getXpForNextLevel(this.META.heroLevel);
      if (needed <= 0 || this.META.xp < needed) break;
      this.META.xp -= needed;
      this.META.heroLevel += 1;
      leveledUp = true;
    }
    if (this.META.heroLevel >= MAX_HERO_LEVEL) {
      this.META.xp = 0;
    }

    if (leveledUp) {
      const nextBonuses = getHeroLevelBonuses(this.META.heroLevel);
      const maxNow = this.getMaxHp();
      const note = getLocalizedHeroUpgradeNote(
        this.META.heroLevel,
        maxNow,
        nextBonuses.attackBonus,
        nextBonuses.upgradeNote,
        lang
      );
      const hpDiff = Math.max(0, maxNow - prevMaxHp);
      if (this.P) {
        this.P.hp = Math.min(maxNow, this.P.hp + Math.max(1, hpDiff + 1));
        this.spawnShockwave(this.P.x + 12, this.P.y - 34, 210, '#ffe27a', 42, 6);
        this.spawnStoryBeam(
          this.P.x + 12,
          '#ffe27a',
          95,
          52,
          lang === 'en' ? `✦ Lv ${this.META.heroLevel} · ${note}` : `✦ سطح ${this.META.heroLevel} · ${note}`
        );
        this.sp(this.P.x + 12, this.P.y - 36, 36, '#ffe9a8', 9, 36, -0.02, 1);
      }
      soundEngine.sfx('stele');
      this.joyTimer = 150;
      this.bnT = 210;
      this.bnS =
        lang === 'en'
          ? `Level Up to ${this.META.heroLevel}! (${note})`
          : `ارتقای سطح به ${this.META.heroLevel}! (${note})`;
      soundEngine.say(
        lang === 'en'
          ? `Your battle experience has grown! Reached Level ${this.META.heroLevel}: ${note}.`
          : `تجربهٔ نبرد تو فزونی یافت! به سطح ${this.META.heroLevel} رسیدی: ${note}.`,
        'narrator'
      );
    }

    this.saveMeta();
    this.emitHud();
  }

  private addScore(points: number): void {
    if (points <= 0 || this.gameMode !== 'campaign') return;
    this.META.score = (this.META.score ?? 0) + Math.round(points * (this.isAdv() ? 1.25 : 1));
  }

  public unlockSkill(skillId: string): boolean {
    const lang = this.Q.lang ?? getLanguage();
    const check = canUnlockSkill(skillId, this.META.unlockedSkills, this.META.skillXp, this.META.heroLevel);
    if (!check.ok) return false;
    const node = getSkillById(skillId);
    if (!node) return false;
    const lNode = getLocalizedSkillNode(node, lang);

    this.META.skillXp -= node.costXp;
    this.META.unlockedSkills = [...this.META.unlockedSkills, node.id];
    if (node.id === 'bw_quiver' && this.P) {
      this.P.ar = Math.min(this.getMaxArrows(), this.P.ar + 5);
    }
    if ((node.id === 'df_fortitude' || node.id === 'df_immortal') && this.P) {
      this.P.hp = Math.min(this.getMaxHp(), this.P.hp + 1);
    }
    if (node.id === 'df_simurgh' && this.P) {
      this.P.en = Math.min(100, Math.max(this.P.en, 35));
    }
    this.saveMeta();

    soundEngine.sfx('pickup');
    this.joyTimer = 130;
    if (this.P) {
      this.spawnShockwave(this.P.x + 12, this.P.y - 34, 175, node.accentColor, 36, 5);
      this.spawnStoryBeam(this.P.x + 12, node.accentColor, 76, 44, `✦ ${lNode.name}`);
      this.sp(this.P.x + 12, this.P.y - 36, 28, node.accentColor, 8, 32, -0.02, 1);
    }
    soundEngine.say(
      lang === 'en'
        ? `Ancient skill "${lNode.name}" awakened: ${lNode.effectSummary}.`
        : `مهارت باستانی «${lNode.name}» بیدار شد: ${lNode.effectSummary}.`,
      'narrator',
      true
    );
    this.emitHud();
    return true;
  }

  public resetSkills(): boolean {
    const lang = this.Q.lang ?? getLanguage();
    if (this.META.unlockedSkills.length === 0) return false;
    const refund = getTotalSpentSkillXp(this.META.unlockedSkills);
    this.META.skillXp += refund;
    this.META.unlockedSkills = [];
    this.saveMeta();
    soundEngine.sfx('bell');
    this.bnT = 140;
    this.bnS =
      lang === 'en'
        ? `Skills reset (+${refund} XP refunded)`
        : `بازگردانی مهارت‌ها (+${refund} امتیاز تجربه)`;
    this.emitHud();
    return true;
  }

  public upgradeWeapon(): boolean {
    const lang = this.Q.lang ?? getLanguage();
    const nextLevel = this.META.weaponTier + 1;
    if (nextLevel >= WEAPON_TIERS.length) return false;
    const nextTier = getLocalizedWeaponTier(getTierByLevel(nextLevel), lang);
    if (
      this.META.shards < nextTier.costShards ||
      this.META.heroLevel < (nextTier.minHeroLevel ?? 1)
    ) {
      return false;
    }

    this.META.shards -= nextTier.costShards;
    this.META.weaponTier = nextLevel;
    this.META.equippedSwordStyle = nextTier.styleId;
    this.saveMeta();

    soundEngine.sfx('pickup');
    this.joyTimer = 140;
    if (this.P) {
      this.spawnShockwave(this.P.x + 12, this.P.y - 34, 180, nextTier.guardColor, 38, 5);
      this.spawnStoryBeam(this.P.x + 12, nextTier.bladeColor, 80, 48, `✦ ${nextTier.name}`);
      this.sp(this.P.x + 12, this.P.y - 36, 30, nextTier.bladeColor, 8, 34, -0.02, 1);
    }
    this.award(
      `weapon-tier-${nextLevel}`,
      lang === 'en' ? `Forged: ${nextTier.name}` : `آهنگری: ${nextTier.name}`
    );
    if (nextLevel >= WEAPON_TIERS.length - 1) {
      this.award('weapon-max');
    }
    soundEngine.say(
      lang === 'en'
        ? `Your blade has been forged into ${nextTier.name} at the Kayanian Forge!`
        : `سلاح تو در کورهٔ کیانی به ${nextTier.name} ارتقا یافت!`,
      'qaren',
      true
    );
    this.emitHud();
    return true;
  }

  public upgradeMace(): boolean {
    const lang = this.Q.lang ?? getLanguage();
    const nextLevel = this.META.maceTier + 1;
    if (nextLevel >= MACE_TIERS.length) return false;
    const nextTier = getLocalizedMaceTier(getMaceTierByLevel(nextLevel), lang);
    if (
      this.META.shards < nextTier.costShards ||
      this.META.heroLevel < (nextTier.minHeroLevel ?? 1)
    ) {
      return false;
    }

    this.META.shards -= nextTier.costShards;
    this.META.maceTier = nextLevel;
    this.saveMeta();

    soundEngine.sfx('pickup');
    this.joyTimer = 140;
    if (this.P) {
      this.spawnShockwave(this.P.x + 12, this.P.y - 34, 180, nextTier.trimColor, 38, 5);
      this.spawnStoryBeam(this.P.x + 12, nextTier.headColor, 80, 48, `✦ ${nextTier.name}`);
      this.sp(this.P.x + 12, this.P.y - 36, 30, nextTier.headColor, 8, 34, -0.02, 1);
    }
    soundEngine.say(
      lang === 'en'
        ? `Your mace has been upgraded to ${nextTier.name} at the Kayanian Forge!`
        : `گرز تو در آهنگری کیانی به ${nextTier.name} ارتقا یافت!`,
      'qaren',
      true
    );
    this.emitHud();
    return true;
  }

  public upgradeBow(): boolean {
    const lang = this.Q.lang ?? getLanguage();
    const nextLevel = this.META.bowTier + 1;
    if (nextLevel >= BOW_TIERS.length) return false;
    const nextTier = getLocalizedBowTier(getBowTierByLevel(nextLevel), lang);
    if (
      this.META.shards < nextTier.costShards ||
      this.META.heroLevel < (nextTier.minHeroLevel ?? 1)
    ) {
      return false;
    }

    this.META.shards -= nextTier.costShards;
    this.META.bowTier = nextLevel;
    if (this.P) {
      this.P.ar = Math.min(this.getMaxArrows(), this.P.ar + 2);
    }
    this.saveMeta();

    soundEngine.sfx('pickup');
    this.joyTimer = 140;
    if (this.P) {
      this.spawnShockwave(this.P.x + 12, this.P.y - 34, 180, nextTier.trimColor, 38, 5);
      this.spawnStoryBeam(this.P.x + 12, nextTier.arrowColor, 80, 48, `✦ ${nextTier.name}`);
      this.sp(this.P.x + 12, this.P.y - 36, 30, nextTier.arrowColor, 8, 34, -0.02, 1);
    }
    soundEngine.say(
      lang === 'en'
        ? `Your bow has been upgraded to ${nextTier.name} at the Kayanian Forge!`
        : `کمان تو در آهنگری کیانی به ${nextTier.name} ارتقا یافت!`,
      'qaren',
      true
    );
    this.emitHud();
    return true;
  }

  public upgradeQuiver(): boolean {
    const lang = this.Q.lang ?? getLanguage();
    const nextLevel = (this.META.quiverTier ?? 0) + 1;
    if (nextLevel >= QUIVER_TIERS.length) return false;
    const nextTier = getLocalizedQuiverTier(getQuiverTierByLevel(nextLevel), lang);
    if (
      this.META.shards < nextTier.costShards ||
      this.META.heroLevel < (nextTier.minHeroLevel ?? 1)
    ) {
      return false;
    }

    this.META.shards -= nextTier.costShards;
    this.META.quiverTier = nextLevel;
    if (this.P) {
      this.P.ar = Math.max(this.P.ar, this.getMaxArrows());
    }
    this.saveMeta();

    soundEngine.sfx('pickup');
    this.joyTimer = 140;
    if (this.P) {
      this.spawnShockwave(this.P.x + 12, this.P.y - 34, 180, nextTier.trimColor, 38, 5);
      this.spawnStoryBeam(this.P.x + 12, nextTier.featherColor, 80, 48, `✦ ${nextTier.name}`);
      this.sp(this.P.x + 12, this.P.y - 36, 30, nextTier.featherColor, 8, 34, -0.02, 1);
    }
    soundEngine.say(
      lang === 'en'
        ? `Your quiver has been upgraded to ${nextTier.name}! Arrow capacity is now ${nextTier.maxArrows}.`
        : `تیردان تو در آهنگری کیانی به ${nextTier.name} ارتقا یافت! ظرفیت تیر اکنون ${nextTier.maxArrows} عدد است.`,
      'qaren',
      true
    );
    this.emitHud();
    return true;
  }

  public equipSwordStyle(styleId: SwordStyleId): void {
    const tier = WEAPON_TIERS.find((t) => t.styleId === styleId);
    if (!tier || tier.level > this.META.weaponTier) return;
    this.META.equippedSwordStyle = styleId;
    this.saveMeta();
    soundEngine.sfx('bell');
    this.emitHud();
  }

  private computeHeroMood(): FacialMood {
    if (!this.P) return 'calm';
    if (this.inv > 65 || this.P.hp <= 1) return 'wounded';
    if (this.P.sg > 0) return 'angry';
    if (this.P.at > 0 || this.P.par > 0 || this.comboCount >= 3) return 'determined';
    if (this.joyTimer > 0) return 'joyful';
    return 'calm';
  }

  private getArenaHudState(): ArenaHudState {
    const lang = this.Q.lang ?? getLanguage();
    const l = LEVELS[this.arenaBiomeIdx] ?? LEVELS[0];
    const activeWeapon = getEffectiveWeaponConfig(this.META.weaponTier, this.META.equippedSwordStyle);
    const activeMace = getMaceTierByLevel(this.META.maceTier);
    return {
      wave: this.arenaWave,
      score: this.arenaScore,
      kills: this.arenaKills,
      maxCombo: this.arenaMaxCombo,
      biomeIndex: this.arenaBiomeIdx,
      biomeName: getLocalizedLevelName(this.arenaBiomeIdx, l?.name || 'تخت جمشید', lang),
      waveState: this.arenaWaveState,
      waveCooldownSec: Math.ceil(this.arenaWaveTimer / 60),
      enemiesRemaining: this.alive,
      elapsedSec: Math.floor(this.arenaElapsedTicks / 60),
      khansCleared: this.arenaKhansCleared,
      weaponName:
        this.P?.wp === 1
          ? getLocalizedMaceTier(activeMace, lang).name
          : getLocalizedWeaponTier(activeWeapon.visualTier, lang).name,
    };
  }

  private getTimeAttackHudState(): TimeAttackHudState {
    const lang = this.Q.lang ?? getLanguage();
    const lv = this.gameMode === 'timeattack' ? this.timeAttackLevel : this.LV;
    const l = LEVELS[lv] ?? LEVELS[0];
    const activeWeapon = getEffectiveWeaponConfig(this.META.weaponTier, this.META.equippedSwordStyle);
    const activeMace = getMaceTierByLevel(this.META.maceTier);
    const elapsedMs = Math.round((this.timeAttackTicks / 60) * 1000);
    const best = this.META.timeAttackBestMs?.[lv];
    return {
      levelIndex: lv,
      levelName: getLocalizedLevelName(lv, l?.name || 'تخت جمشید', lang),
      elapsedMs,
      deaths: this.timeAttackDeaths,
      kills: this.timeAttackKills,
      finished: this.timeAttackFinished,
      bestMs: typeof best === 'number' ? best : null,
      isNewRecord: this.timeAttackIsNewRecord,
      weaponName:
        this.P?.wp === 1
          ? getLocalizedMaceTier(activeMace, lang).name
          : getLocalizedWeaponTier(activeWeapon.visualTier, lang).name,
    };
  }

  public getHudSnapshot(): HudSnapshot {
    const lang = this.Q.lang ?? getLanguage();
    const l = LEVELS[this.LV];
    const maxHp = this.getMaxHp();
    const bonuses = getHeroLevelBonuses(this.META.heroLevel);
    return {
      phase: this.phase,
      gameMode: this.gameMode,
      arena: this.getArenaHudState(),
      timeAttack: this.getTimeAttackHudState(),
      levelIndex: this.LV,
      levelName: getLocalizedLevelName(this.LV, l?.name || '', lang),
      levelSub: getLocalizedLevelSub(this.LV, l?.sub || '', lang),
      hp: this.P?.hp ?? maxHp,
      maxHp,
      farr: this.farr,
      energy: this.P?.en ?? 0,
      surgeActive: (this.P?.sg ?? 0) > 0,
      arrows: this.P?.ar ?? 0,
      maxArrows: this.getMaxArrows(),
      aliveEnemies: this.alive,
      totalEnemies: this.total,
      weapon: this.P?.wp ?? 0,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      abilities: { ...(this.P?.ab ?? {}) },
      canContinue: this.META.maxLV > 0,
      progressPct: Math.max(0, Math.min(100, Math.round(((this.P?.x ?? 0) / Math.max(1, this.LEN)) * 100))),
      heroMood: this.computeHeroMood(),
      nearbyInteraction: this.nearbyInteraction,
      activeDialogue: this.activeDialogue,
      dialogueState: this.dialogueState,
      isDialogueUiLocked: this.isDialogueUiLocked(),
      activePuzzleLevel: this.activePuzzleLevel,
      solvedPuzzles: [...(this.META.solvedPuzzles ?? [])],
      trust: { ...this.META.trust },
      questStatus: { ...this.META.questStatus },
      questProgress: { ...this.META.questProgress },
      activeBlessings: [...this.META.activeBlessings],
      storyFlags: [...(this.META.storyFlags ?? [])],
      choiceHistory: [...(this.META.choiceHistory ?? [])],
      alignment: { ...this.META.alignment },
      achievedEnding: this.META.achievedEnding,
      shards: this.META.shards,
      weaponTier: this.META.weaponTier,
      maceTier: this.META.maceTier,
      bowTier: this.META.bowTier,
      quiverTier: this.META.quiverTier ?? 0,
      equippedSwordStyle: this.META.equippedSwordStyle,
      xp: this.META.xp,
      xpToNext: getXpForNextLevel(this.META.heroLevel),
      skillXp: this.META.skillXp,
      score: this.META.score ?? 0,
      unlockedSkills: [...this.META.unlockedSkills],
      heroLevel: this.META.heroLevel,
      heroAttackBonus: bonuses.attackBonus,
      dashCooldownRatio: Math.max(
        0,
        Math.min(
          1,
          (this.P?.dcd ?? 0) /
            Math.max(
              1,
              getEffectiveDashCooldown(
                normalizeStageUpgrades(this.META.stageUpgrades).dash,
                this.getSkillBonuses().dashCdReduction
              )
            )
        )
      ),
      airDashReady: Boolean((this.P?.ad ?? 1) > 0),
      zoom: this.zoomTarget,
      activeSecretRelic: this.activeSecretRelic,
      secretProximity: this.secretProximity,
      secretHintLabel: this.secretHintLabel,
      collectedSecretRelics: [...(this.META.collectedSecretRelics ?? [])],
      lightOrbs: this.META.lightOrbs ?? 0,
      stageUpgrades: normalizeStageUpgrades(this.META.stageUpgrades),
      pendingStageClear: this.pendingStageClear ? { ...this.pendingStageClear } : null,
      activeFountainCutscene: this.activeFountainCutscene ? { ...this.activeFountainCutscene } : null,
      difficulty: this.Q.difficulty ?? 'beginner',
      customHero: this.customHero,
    };
  }

  public setTransitionRunner(runner: ((commit: () => void, label?: string) => void) | null): void {
    this.transitionRunner = runner;
  }

  public setCustomHero(profile: CustomHeroProfile | null): void {
    this.customHero = profile;
    this.emitHud();
  }

  public isDialogueUiLocked(): boolean {
    return this.dialogueState !== 'IDLE' || Boolean(this.activeDialogue);
  }

  public beginDialogueStepNarration(sequenceId: number): void {
    if (!this.activeDialogue || this.activeDialogue.sequenceId !== sequenceId) return;
    if (this.activeDialogue.outcomeOnly) return;
    if (this.dialogueState !== 'NARRATING_STEP') {
      this.dialogueState = 'NARRATING_STEP';
      this.emitHud();
    }
  }

  public markDialogueStepSettled(sequenceId: number): void {
    if (!this.activeDialogue || this.activeDialogue.sequenceId !== sequenceId) return;
    if (this.activeDialogue.outcomeOnly) return;
    if (this.dialogueState !== 'AWAITING_INPUT') {
      this.dialogueState = 'AWAITING_INPUT';
      this.emitHud();
    }
  }

  public completeDialogueSequence(sequenceId: number): void {
    if (!this.activeDialogue || this.activeDialogue.sequenceId !== sequenceId) return;
    this.dialogueState = 'UNLOCKING';
    this.activeDialogue = null;
    this.dialogueState = 'IDLE';
    this.emitHud();
  }

  public getZoom(): number {
    return this.zoomTarget;
  }

  public setZoom(z: number): void {
    const clamped = Math.max(0.7, Math.min(1.65, Math.round(z * 100) / 100));
    if (clamped === this.zoomTarget) return;
    this.zoomTarget = clamped;
    this.emitHud();
  }

  public zoomIn(): void {
    this.setZoom(this.zoomTarget + 0.15);
  }

  public zoomOut(): void {
    this.setZoom(this.zoomTarget - 0.15);
  }

  public resetZoom(): void {
    this.setZoom(1);
  }

  public handleResize(): void {
    this.renderer.fit(this.Q);
  }

  public setCompactHud(compact: boolean): void {
    this.compactHud = compact;
  }

  public setHudTopInset(px: number): void {
    this.hudTopInset = Math.max(0, Math.min(130, Math.round(px)));
  }

  public setTouchBowPitch(offset: number): void {
    if (!this.bowAiming) return;
    this.bowUsingCursor = false;
    this.bowPitchOffset = Math.max(-1.25, Math.min(0.95, offset));
    this.updateBowAimGeometry();
  }

  public onHud(fn: (hud: HudSnapshot) => void): () => void {
    this.hudListeners.add(fn);
    fn(this.getHudSnapshot());
    return () => this.hudListeners.delete(fn);
  }

  public onMeta(fn: (meta: MetaProgress) => void): () => void {
    this.metaListeners.add(fn);
    fn(this.getMeta());
    return () => this.metaListeners.delete(fn);
  }

  public onFps(fn: (fps: string) => void): () => void {
    this.fpsListeners.add(fn);
    return () => this.fpsListeners.delete(fn);
  }

  public onPauseChange(fn: (paused: boolean) => void): () => void {
    this.pauseListeners.add(fn);
    return () => this.pauseListeners.delete(fn);
  }

  public onAchievementUnlock(fn: (ev: AchievementUnlockEvent) => void): () => void {
    this.achievementListeners.add(fn);
    return () => this.achievementListeners.delete(fn);
  }

  public onAdGateRequest(fn: () => void): () => void {
    this.adGateListeners.add(fn);
    return () => this.adGateListeners.delete(fn);
  }

  private requestAdGate(): void {
    this.adGateListeners.forEach((fn) => fn());
  }

  public completeAdAction(mode: 'restart' | 'continue'): void {
    this.setPaused(false);
    if (mode === 'continue' && this.SVD) {
      this.loadManualGame();
    } else {
      this.begin(true);
    }
  }

  public claimSecretRelic(): void {
    if (!this.activeSecretRelic) return;
    this.activeSecretRelic = null;
    this.setPaused(false);
    this.emitHud();
  }

  private openSecretRelicShowcase(relic: AncientRelicDef, chest: SecretChestWorldState): void {
    const lang = this.Q.lang ?? getLanguage();
    const lRelic = getLocalizedRelic(relic, lang);
    if (!this.META.collectedSecretRelics) this.META.collectedSecretRelics = [];
    const firstTime = !this.META.collectedSecretRelics.includes(relic.id);
    if (firstTime) {
      this.META.collectedSecretRelics.push(relic.id);
      this.META.shards += relic.shardReward;
      this.grantXp(relic.xpReward, chest.chestX, chest.chestY - 70);
      this.saveMeta();
    }
    this.P.hp = this.getMaxHp();
    this.Fx.push({ x: chest.chestX, y: chest.chestY - 96, s: `✦ ${lRelic.title}`, l: 110, col: '#ffe27a' });
    this.bnT = 220;
    this.bnS =
      lang === 'en'
        ? `Ancient Relic Discovered: ${lRelic.title}`
        : `گنجینه باستانی یافت شد: ${lRelic.title}`;
    soundEngine.say(
      lang === 'en'
        ? `You discovered the ancient relic "${lRelic.title}" inside the hidden vault!`
        : `گنجینهٔ باستانی «${lRelic.title}» را از تالار پنهان کشف کردی!`,
      'narrator',
      true
    );
    this.activeSecretRelic = relic;
    this.setPaused(true);
    this.emitHud();
  }

  private emitHud(): void {
    const snap = this.getHudSnapshot();
    this.hudListeners.forEach((fn) => fn(snap));
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) this.keys = {};
    this.pauseListeners.forEach((fn) => fn(this.paused));
  }

  public togglePause(): void {
    this.setPaused(!this.paused);
  }

  public pressControl(k: string, down: boolean): void {
    if (this.paused || this.activeDialogue || this.activePuzzleLevel !== null) return;
    if (down) {
      if (this.phase !== 'play') {
        if (this.phase === 'over' && this.gameMode === 'arena') return;
        if (this.phase === 'win' && this.gameMode === 'timeattack') return;
        if (this.phase === 'over') {
          if (Date.now() > this.lock) this.requestAdGate();
          return;
        }
        if (Date.now() > this.lock) this.begin();
        return;
      }
      this.keys[k] = 1;
      if (k === 'up') {
        this.keys.aimUp = 1;
        this.pr.up = 1;
      } else if (k === 'down') {
        this.pr.down = 1;
      }
      if (k === 'bow') {
        this.bowUsingCursor = false;
        this.beginBowAim(false);
        return;
      }
      if (['jump', 'atk', 'dash', 'par', 'interact', 'sur', 'wpn', 'drop'].includes(k)) {
        this.pr[k] = 1;
      }
    } else {
      this.keys[k] = 0;
      if (k === 'up') {
        this.keys.aimUp = 0;
      }
      if (k === 'bow') {
        this.releaseBowAim();
      }
    }
  }

  private beginBowAim(fromCursor: boolean): void {
    if (this.phase !== 'play' || this.paused || this.activeDialogue || this.activePuzzleLevel !== null) return;
    const lang = this.Q.lang ?? getLanguage();
    if (!this.P?.ab.bow) {
      this.Fx.push({
        x: this.P.x + 12,
        y: this.P.y - 70,
        s: lang === 'en' ? 'Bow not unlocked yet' : 'کمان را هنوز نداری',
        l: 50,
      });
      return;
    }
    if (this.P.ar <= 0) {
      this.Fx.push({
        x: this.P.x + 12,
        y: this.P.y - 70,
        s: lang === 'en' ? 'Out of arrows' : 'بدون تیر',
        l: 50,
      });
      return;
    }
    if (!this.bowAiming) {
      this.bowAiming = true;
      this.bowPendingRelease = false;
      this.bowPitchOffset = -0.04;
      if (!fromCursor) {
        this.bowUsingCursor = false;
      }
      this.updateBowAimGeometry();
      soundEngine.sfx('bow_draw');
    }
  }

  private releaseBowAim(): void {
    if (this.bowAiming) {
      this.bowPendingRelease = true;
    }
  }

  private updateBowAimGeometry(): void {
    if (!this.P) return;
    const crouchT = this.P.crouchT ?? (this.P.crouch ? 1 : 0);
    const bowOrg = puppetReady()
      ? heroBowOrigin(this.P.x, this.P.y, this.P.f, crouchT)
      : { x: this.P.x + 12 + this.P.f * 4, y: this.P.y - 43 + crouchT * 15 };
    const ox = bowOrg.x;
    const oy = bowOrg.y;
    if (this.bowUsingCursor) {
      const z = this.zoom || 1;
      const anchorX =
        this.phase === 'play'
          ? Math.max(200, Math.min(W - 200, W * 0.5 + (this.P.x + 12 - this.cam - W * 0.5) * 0.6))
          : W / 2;
      const anchorY =
        this.phase === 'play' ? Math.max(120, Math.min(H - 90, this.P.y - 50 - this.camY)) : H / 2;
      const wx = anchorX + (this.mouseScreenX - anchorX) / z + this.cam;
      const wy = anchorY + (this.mouseScreenY - anchorY) / z + this.camY;
      this.bowAimWorldX = wx;
      this.bowAimWorldY = wy;
      const dx = wx - ox;
      const dy = wy - oy;
      if (Math.hypot(dx, dy) > 8) {
        this.bowAimAngle = Math.atan2(dy, dx);
        if (Math.abs(dx) > 6 && this.P.at <= 0 && this.P.dash <= 0) {
          this.P.f = dx >= 0 ? 1 : -1;
        }
      }
    } else {
      const pitch = Math.max(-1.25, Math.min(0.95, this.bowPitchOffset));
      this.bowAimAngle = this.P.f >= 0 ? pitch : Math.PI - pitch;
      this.bowAimWorldX = ox + Math.cos(this.bowAimAngle) * 190;
      this.bowAimWorldY = oy + Math.sin(this.bowAimAngle) * 190;
    }
  }

  public triggerInteract(): void {
    if (this.phase !== 'play' || this.paused || this.activeDialogue || this.activePuzzleLevel !== null) return;
    this.handleInteract();
  }

  public enterPuzzleMode(): void {
    if (this.phase !== 'play' || this.activeDialogue || !this.puzzleGate) return;
    const lang = this.Q.lang ?? getLanguage();
    this.keys = {};
    this.pr = {};
    this.activePuzzleLevel = this.LV;
    const puz = getLocalizedPuzzle(getPuzzleForLevel(this.LV), lang);
    soundEngine.sfx('stele');
    soundEngine.say(
      lang === 'en'
        ? `Entering ${puz.title}. ${puz.objectiveHint}`
        : `ورود به ${puz.title}. ${puz.objectiveHint}`,
      'narrator',
      true
    );
    this.emitHud();
  }

  public exitPuzzleMode(): void {
    if (this.activePuzzleLevel === null) return;
    this.activePuzzleLevel = null;
    this.puzzleSuppression = true;
    this.keys = {};
    this.pr = {};
    this.emitHud();
  }

  public completeActivePuzzle(levelIndex: number): void {
    const lang = this.Q.lang ?? getLanguage();
    if (!this.META.solvedPuzzles) this.META.solvedPuzzles = [];
    const firstTime = !this.META.solvedPuzzles.includes(levelIndex);
    if (firstTime) {
      this.META.solvedPuzzles.push(levelIndex);
      this.META.shards += 2;
      this.addScore(300);
      this.grantXp(60, this.puzzleGate?.x ?? this.P?.x, (this.P?.y ?? GY) - 70);
    }
    this.saveMeta();

    if (this.puzzleGate && this.puzzleGate.levelIndex === levelIndex) {
      this.puzzleGate.solved = true;
    }
    this.activePuzzleLevel = null;
    this.puzzleSuppression = true;
    this.keys = {};
    this.pr = {};

    this.farr = 100;
    if (this.P) {
      this.P.hp = Math.min(this.getMaxHp(), this.P.hp + 1);
      this.P.en = Math.min(100, this.P.en + 35);
    }
    this.inv = 90;
    this.joyTimer = 150;
    this.shk = 10;

    const puz = getLocalizedPuzzle(getPuzzleForLevel(levelIndex), lang);
    const gx = this.puzzleGate?.x ?? (this.P?.x ?? 0) + 12;
    const gy = getGroundYAt(this.S, gx);
    this.spawnStoryBeam(
      gx,
      puz.biomeTheme.accent,
      110,
      62,
      lang === 'en' ? `✦ ${puz.title} Unlocked` : `✦ ${puz.title} گشوده شد`
    );
    this.spawnShockwave(gx, gy - 45, 240, puz.biomeTheme.accent, 44, 6);
    this.sp(gx, gy - 45, 42, puz.biomeTheme.accent, 9, 42, -0.02, 1);
    soundEngine.sfx('pickup');
    soundEngine.say(puz.completionLine, 'narrator', false);

    this.award('first-puzzle', lang === 'en' ? 'First Seal Opener' : 'گشایندهٔ نخستین معما');
    if ((this.META.solvedPuzzles?.length ?? 0) >= 7) {
      this.award('seven-puzzles-master');
    }
    this.emitHud();
  }

  public chooseDialogueOption(choice: DialogueChoice): void {
    if (!this.activeDialogue) return;
    const eff = choice.effects;

    if (eff.trustDelta) {
      for (const [k, delta] of Object.entries(eff.trustDelta)) {
        const cid = k as CharacterId;
        this.META.trust[cid] = Math.max(-50, Math.min(100, (this.META.trust[cid] ?? 0) + (delta ?? 0)));
      }
    }
    if (eff.alignmentDelta) {
      this.META.alignment.honor += eff.alignmentDelta.honor ?? 0;
      this.META.alignment.wisdom += eff.alignmentDelta.wisdom ?? 0;
      this.META.alignment.fury += eff.alignmentDelta.fury ?? 0;
    }
    if (eff.startQuestId && this.META.questStatus[eff.startQuestId] !== 'completed') {
      this.META.questStatus[eff.startQuestId] = 'active';
      this.META.questProgress[eff.startQuestId] = this.META.questProgress[eff.startQuestId] ?? 0;
      this.refreshWorldRelics();
    }
    if (eff.completeQuestId) {
      const qDef = SIDE_QUESTS.find((q) => q.id === eff.completeQuestId);
      if (qDef) {
        this.completeSideQuest(qDef, undefined, true);
      } else {
        this.META.questStatus[eff.completeQuestId] = 'completed';
        this.refreshWorldRelics();
      }
    }
    if (eff.grant) {
      if (eff.grant.hp) this.P.hp = Math.max(1, Math.min(this.getMaxHp(), this.P.hp + eff.grant.hp));
      if (eff.grant.arrows) this.P.ar = Math.min(this.getMaxArrows(), this.P.ar + eff.grant.arrows);
      if (eff.grant.farr) this.farr = Math.max(0, Math.min(100, this.farr + eff.grant.farr));
      if (eff.grant.energy) this.P.en = Math.min(100, this.P.en + eff.grant.energy);
      if (eff.grant.shards) {
        this.META.shards += eff.grant.shards;
      }
      if (eff.grant.lightOrbs) {
        this.META.lightOrbs = (this.META.lightOrbs ?? 0) + eff.grant.lightOrbs;
      }
      if (eff.grant.bossWeakness) {
        for (const e of this.E) {
          if (e.big && !e.dead) {
            e.hp = Math.max(8, Math.round(e.hp * 0.8));
          }
        }
      }
    }

    if (!this.META.storyFlags) this.META.storyFlags = [];
    const flagSet = new Set(this.META.storyFlags);
    if (eff.clearFlags) {
      for (const fl of eff.clearFlags) flagSet.delete(fl);
    }
    if (eff.setFlag) flagSet.add(eff.setFlag);
    if (eff.setFlags) {
      for (const fl of eff.setFlags) flagSet.add(fl);
    }
    this.META.storyFlags = Array.from(flagSet);

    const encId = this.activeDialogue.encounterId;
    const activeNode = this.activeDialogue.node;
    if (!this.META.completedDialogues.includes(encId)) {
      this.META.completedDialogues.push(encId);
    }

    const lang = this.Q.lang ?? getLanguage();
    if (!activeNode.id.endsWith('-revisit')) {
      if (!this.META.choiceHistory) this.META.choiceHistory = [];
      const charProf = CHARACTERS[activeNode.characterId];
      const charName = charProf ? getLocalizedCharacter(charProf, lang).name : encId;
      const record: StoryChoiceRecord = {
        eventId: encId,
        eventTitle: activeNode.dilemmaTitle || charName,
        levelIndex: this.LV,
        choiceId: choice.id,
        choiceLabel: choice.label,
        consequenceSummary: choice.consequenceSummary || choice.consequenceHint,
        category: choice.category || activeNode.category || 'moral',
        timestamp: Date.now(),
      };
      const existingIdx = this.META.choiceHistory.findIndex((r) => r.eventId === encId);
      if (existingIdx >= 0) {
        this.META.choiceHistory[existingIdx] = record;
      } else {
        this.META.choiceHistory.push(record);
      }
    }

    // Update NPC mood in world
    const charId = activeNode.characterId;
    const worldNpc = this.npcs.find((n) => n.encounterId === encId);
    if (worldNpc) {
      worldNpc.talked = true;
      worldNpc.mood = (eff.trustDelta?.[charId] ?? 0) >= 0 ? 'joyful' : 'worried';
    }

    // Dramatic choice VFX
    this.joyTimer = 140;
    this.spawnShockwave(this.P.x + 12, this.P.y - 34, 150, '#ffe27a', 34, 4);
    this.spawnStoryBeam(this.P.x + 12, CHARACTERS[charId]?.accentColor || '#ffe27a', 75, 42);
    this.sp(this.P.x + 12, this.P.y - 40, 26, '#ffe9a8', 7, 30, -0.02, 1);
    soundEngine.sfx('stele');

    this.dialogueState = 'RESOLVING_CHOICE';
    this.saveMeta();

    if (choice.nextNodeId && DIALOGUE_NODES[choice.nextNodeId]) {
      const nextNode = getLocalizedDialogueNode(DIALOGUE_NODES[choice.nextNodeId], lang);
      this.dialogueState = 'OPENING';
      this.activeDialogue = {
        sequenceId: this.nextDialogueSeqId++,
        encounterId: encId,
        node: nextNode,
        lastOutcome: choice.outcomeMessage,
      };
    } else if (choice.outcomeMessage && choice.outcomeMessage.trim()) {
      this.bnT = 180;
      this.bnS = choice.outcomeMessage;
      this.dialogueState = 'FINISHING_SUBTITLE';
      this.activeDialogue = {
        sequenceId: this.nextDialogueSeqId++,
        encounterId: encId,
        node: activeNode,
        lastOutcome: choice.outcomeMessage,
        outcomeOnly: true,
      };
    } else {
      this.activeDialogue = null;
      this.dialogueState = 'IDLE';
    }
    this.emitHud();
  }

  public closeDialogue(): void {
    if (!this.activeDialogue || this.activeDialogue.node.isCrossroad) return;
    soundEngine.resetNarration();
    this.activeDialogue = null;
    this.dialogueState = 'IDLE';
    this.emitHud();
  }

  public begin(skipIntro = false): void {
    if (this.phase === 'start' || this.phase === 'over' || this.phase === 'win') {
      soundEngine.resetNarration();
    }
    this.gameMode = 'campaign';
    soundEngine.initAudio();
    soundEngine.musicOn();

    if (this.phase === 'intro') {
      if (this.tick - this.introT > 60) this.endIntro();
      return;
    }
    if (!skipIntro && this.phase === 'start' && !this.introSeen && this.Q.intro) {
      this.startIntro();
      return;
    }
    this.resetPlayer();
    this.phase = 'play';
    soundEngine.musicMode('game');
    this.emitHud();
  }

  public startArena(startBiomeIndex = 0): void {
    const safeBiome = ((startBiomeIndex % LEVELS.length) + LEVELS.length) % LEVELS.length;
    ensureAllPanoramasLoaded();
    soundEngine.resetNarration();
    soundEngine.initAudio();
    soundEngine.musicOn();
    this.setPaused(false);
    this.pendingStageClear = null;
    this.gameMode = 'arena';
    this.arenaStartBiome = safeBiome;
    this.arenaBiomeIdx = safeBiome;
    this.arenaWave = 1;
    this.arenaScore = 0;
    this.arenaKills = 0;
    this.arenaMaxCombo = 0;
    this.arenaWaveState = 'combat';
    this.arenaWaveTimer = 0;
    this.arenaElapsedTicks = 0;
    this.arenaKhansCleared = 0;
    this.arenaWaveTookDamage = false;

    this.resetPlayer();
    this.P.ab = {
      ...this.META.abilities,
      dash: 1,
      wj: 1,
      dj: 1,
      bow: 1,
      gz: 1,
    };
    this.P.ar = this.getMaxArrows();
    this.P.en = Math.max(35, this.getSkillBonuses().startEnergyBonus);

    const lang = this.Q.lang ?? getLanguage();
    const lvName = getLocalizedLevelName(safeBiome, LEVELS[safeBiome].name, lang);
    this.loadArenaStage(safeBiome, false);
    this.spawnArenaWave(1);
    this.phase = 'play';
    this.bnT = 180;
    this.bnS = lang === 'en' ? `Battle Arena · ${lvName}` : `عرصه مبارزه · ${lvName}`;
    soundEngine.musicMode('game');
    soundEngine.say(
      lang === 'en'
        ? `Welcome to the Battle Arena in ${lvName}! Stand firm against relentless waves of shadows.`
        : `به عرصه مبارزه در ${lvName} خوش آمدی! تا آخرین نفس در برابر موج‌های بی‌امان سایه‌ها بایست.`,
      'narrator',
      true
    );
    this.emitHud();
  }

  public startTimeAttack(levelIndex: number): boolean {
    if (!this.isLevelCompleted(levelIndex)) return false;
    const lang = this.Q.lang ?? getLanguage();
    const safeLv = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    ensureAllPanoramasLoaded();
    prefetchPanoramaCluster(safeLv);
    soundEngine.resetNarration();
    soundEngine.initAudio();
    soundEngine.musicOn();
    this.setPaused(false);
    this.pendingStageClear = null;

    this.gameMode = 'timeattack';
    this.timeAttackLevel = safeLv;
    this.timeAttackTicks = 0;
    this.timeAttackDeaths = 0;
    this.timeAttackKills = 0;
    this.timeAttackFinished = false;
    this.timeAttackIsNewRecord = false;
    this.timeAttackCheckpointX = 60;

    this.resetPlayer();
    this.P.ab = {
      ...this.META.abilities,
      dash: 1,
      wj: 1,
      dj: 1,
      bow: 1,
      gz: 1,
    };
    this.P.ar = this.getMaxArrows();
    this.P.en = Math.max(35, this.getSkillBonuses().startEnergyBonus);

    this.loadLevel(safeLv, true);
    this.npcs = [];
    this.relics = [];
    this.puzzleGate = null;
    this.combatGates = [];
    this.activeFountainCutscene = null;
    this.puzzleSuppression = true;
    this.activeDialogue = null;
    this.dialogueState = 'IDLE';
    this.activePuzzleLevel = null;
    this.nearbyInteraction = null;

    this.P.x = 60;
    this.P.y = getGroundYAt(this.S, this.P.x + this.P.w * 0.5);
    this.P.vx = 0;
    this.P.vy = 0;
    this.lastSafePos = { x: this.P.x, y: this.P.y, lv: safeLv };
    this.prevValidPos = { x: this.P.x, y: this.P.y, lv: safeLv };
    this.stuckFrames = 0;
    this.snapCameraToPlayer();
    this.hist = [];
    this.tr = [];
    this.phase = 'play';
    this.ban = 140;
    this.bnT = 160;
    const taName = getLocalizedLevelName(safeLv, LEVELS[safeLv].name, lang);
    this.bnS = lang === 'en' ? `Time Attack · ${taName}` : `سرعت‌دو · ${taName}`;
    soundEngine.musicMode('game');
    soundEngine.say(
      lang === 'en'
        ? `Time Attack trial in ${taName} has begun! Reach the exit gate with maximum speed.`
        : `آزمون سرعت‌دو در ${taName} آغاز شد! با بیشترین شتاب به دروازه پایان برس.`,
      'narrator',
      true
    );
    this.emitHud();
    return true;
  }

  public exitToMenu(): void {
    this.setPaused(false);
    this.pendingStageClear = null;
    this.gameMode = 'campaign';
    this.activeDialogue = null;
    this.dialogueState = 'IDLE';
    this.activePuzzleLevel = null;
    soundEngine.resetNarration();
    this.resetPlayer();
    this.phase = 'start';
    soundEngine.musicMode('game');
    this.emitHud();
  }

  private loadArenaStage(biomeIdx: number, preservePlayer: boolean): void {
    const idx = ((biomeIdx % LEVELS.length) + LEVELS.length) % LEVELS.length;
    this.LV = idx;
    this.arenaBiomeIdx = idx;
    prefetchPanoramaCluster(idx);
    const l = LEVELS[idx];
    soundEngine.setTheme(l.th);

    this.LEN = 1720;
    this.S = [
      [0, GY, 1720, 140],
      [0, 355, 210, 105],
      [1510, 355, 210, 105],
      [195, 408, 65, 52],
      [1460, 408, 65, 52],
      [330, 338, 175, 18],
      [1215, 338, 175, 18],
      [560, 348, 130, 16],
      [1030, 348, 130, 16],
      [720, 265, 280, 18],
    ];
    this.spikes = [];
    this.cps = [120, 860, 1520];
    this.cp = 1;
    this.E = [];
    this.alive = 0;
    this.total = 0;
    this.Rk = [];
    this.WV = [];
    this.CH = [];
    this.WF = [];
    this.DR = [];
    this.AB = [];
    this.AR = [];
    this.EA = [];
    this.Orb = [];
    this.Fx = [];
    this.SV = [];
    this.wallFlames = [];
    this.flameWheels = [];
    this.groundBlades = [];
    this.crumblingPlatforms = [];
    this.wallDarts = [];
    this.breakableWalls = [];
    this.debris = [];
    this.collapsibleColumns = [];
    this.ropes = [];
    this.pipes = [];
    this.ladders = [];
    this.quivers = [];
    this.combatGates = [];
    this.activeFountainCutscene = null;
    this.puzzleGate = null;
    this.activePuzzleLevel = null;
    this.puzzleSuppression = false;
    this.worldShards = [];
    this.secretChests = [];
    this.activeSecretRelic = null;
    this.secretProximity = 0;
    this.secretHintLabel = null;
    this.shockwaves = [];
    this.storyBeams = [];
    this.worldLightOrbs = [];
    this.simurghWaves = [];
    this.lightningHazards = [];
    this.torches = [];
    this.activeDialogue = null;
    this.dialogueState = 'IDLE';
    this.nearbyInteraction = null;
    this.npcs = [];
    this.relics = [];
    this.bossVictory = null;
    this.trialEvent = this.createTrialEventForLevel(idx);
    this.weather.reset(idx, this.Q.parts);
    this.buildReactiveProps(idx);
    this.syncLevelArtForCurrentScene(idx);

    if (!preservePlayer) {
      this.P.x = 848;
      this.P.y = GY;
      this.P.vx = 0;
      this.P.vy = 0;
      this.snapCameraToPlayer();
    } else {
      this.P.x = Math.max(70, Math.min(this.LEN - 95, this.P.x));
      this.P.y = Math.min(this.P.y, getGroundYAt(this.S, this.P.x + this.P.w * 0.5));
      this.snapCameraToPlayer();
    }
    this.ban = 150;
  }

  private spawnArenaWave(wave: number): void {
    this.arenaWave = wave;
    this.arenaWaveTookDamage = false;
    this.E = [];
    this.Rk = [];
    this.WV = [];
    this.EA = [];

    const isBossWave = wave % 5 === 0;
    if (isBossWave) {
      this.arenaWaveState = 'boss';
      const bossPool = [0, 3, 4, 5, 1, 6, 2];
      const bt = bossPool[(Math.floor(wave / 5) - 1) % bossPool.length];
      const spawnX = this.P.x < 860 ? 1290 : 380;
      const boss = this.mkBoss(spawnX, 130, 1540, bt);
      const scaleMult = 1 + Math.max(0, Math.floor((wave - 5) / 10)) * 0.35;
      boss.hp = Math.round(boss.hp * scaleMult);
      boss.mhp = boss.hp;
      boss.act = 1;
      this.E.push(boss);

      const escortCount = Math.min(4, Math.floor(wave / 5));
      const escortTypes: EnemyType[] = ['a', 'w', 's', 'm'];
      for (let i = 0; i < escortCount; i++) {
        const sideRight = i % 2 === 0;
        const ex = sideRight ? 1420 + (i * 45) : 160 + (i * 45);
        const ety = escortTypes[i % escortTypes.length];
        const e = this.mkEnemy(ety, ex, 60, 1620);
        e.d = sideRight ? -1 : 1;
        this.E.push(e);
      }

      const lang = this.Q.lang ?? getLanguage();
      const dlg = getLocalizedBossDialogue(bt, lang);
      this.bnT = 180;
      this.bnS =
        lang === 'en'
          ? `Wave ${wave}: Confronting ${dlg.name}!`
          : `موج ${wave}: رویارویی با ${dlg.name}!`;
      soundEngine.sfx(bt === 3 || bt === 5 ? 'haman_slam' : 'roar');
      soundEngine.say(dlg.intro, dlg.speaker, true);
      this.spawnShockwave(boss.x + 14, boss.y - 80, 260, '#ffe27a', 36, 5);
    } else {
      const lang = this.Q.lang ?? getLanguage();
      this.arenaWaveState = 'combat';
      const pool: EnemyType[] = ['s', 'a'];
      if (wave >= 2) pool.push('w', 'g');
      if (wave >= 3) pool.push('b', 'x');
      if (wave >= 4) pool.push('c', 'm');
      if (wave >= 6) pool.push('k');

      const count = Math.min(16, 3 + Math.floor(wave * 1.15));
      const hpExtra = wave >= 6 ? Math.floor((wave - 3) / 4) : 0;

      for (let i = 0; i < count; i++) {
        const ty = pool[(i + wave * 2) % pool.length];
        let ex = i % 2 === 0 ? 90 + (i * 37) % 240 : 1380 + (i * 37) % 240;
        if (Math.abs(ex - this.P.x) < 260) {
          ex = this.P.x < 860 ? 1480 - (i % 3) * 55 : 180 + (i % 3) * 55;
        }
        const e = this.mkEnemy(ty, ex, 45, this.LEN - 75);
        e.hp += hpExtra;
        e.mhp = e.hp;
        e.d = ex > this.P.x ? -1 : 1;
        e.cw = Math.max(20, 48 - Math.min(28, wave * 2));
        if (ty !== 'a' && ty !== 'm') {
          e.aiRole = i % 3 === 1 ? 'flanker' : 'vanguard';
        }
        this.E.push(e);
      }
      this.bnT = 120;
      this.bnS = lang === 'en' ? `Wave ${wave}` : `موج ${wave}`;
    }

    this.alive = this.total = this.E.length;
    this.emitHud();
  }

  private stepArena(): void {
    if (this.phase !== 'play') return;
    const lang = this.Q.lang ?? getLanguage();
    this.arenaElapsedTicks++;
    if (this.comboCount > this.arenaMaxCombo) {
      this.arenaMaxCombo = this.comboCount;
    }

    if (this.arenaWaveState === 'intermission') {
      this.arenaWaveTimer--;
      if (this.arenaWaveTimer <= 0) {
        const nextWave = this.arenaWave + 1;
        if ((nextWave - 1) % 3 === 0) {
          this.arenaKhansCleared++;
          const nextBiome =
            (this.arenaStartBiome + Math.floor((nextWave - 1) / 3)) % LEVELS.length;
          this.P.hp = Math.min(this.getMaxHp(), this.P.hp + 2);
          const arrowCap = this.getMaxArrows();
          this.P.ar = Math.min(arrowCap, this.P.ar + Math.max(4, Math.ceil(arrowCap * 0.35)));
          this.P.en = Math.min(100, this.P.en + 25);
          this.farr = 100;
          this.loadArenaStage(nextBiome, true);
          this.spawnShockwave(this.P.x + 12, this.P.y - 30, 240, '#ffe27a', 36, 5);
          soundEngine.sfx('bell');
          const nextName = getLocalizedLevelName(nextBiome, LEVELS[nextBiome].name, lang);
          soundEngine.say(
            lang === 'en'
              ? `Wave ${nextWave}! Battle shifts to ${nextName}.`
              : `موج ${nextWave}! میدان نبرد به ${nextName} منتقل شد.`,
            'narrator',
            true
          );
        }
        this.spawnArenaWave(nextWave);
      }
      return;
    }

    const aliveNow = this.E.reduce((acc, e) => acc + (e.dead ? 0 : 1), 0);
    this.alive = aliveNow;
    if (aliveNow === 0) {
      const clearBonus =
        120 + this.arenaWave * 45 + (this.arenaWaveTookDamage ? 0 : 100);
      this.arenaScore += clearBonus;
      const healAmt = this.arenaWave % 5 === 0 ? 2 : 1;
      this.P.hp = Math.min(this.getMaxHp(), this.P.hp + healAmt);
      const arrowCap = this.getMaxArrows();
      this.P.ar = Math.min(arrowCap, this.P.ar + Math.max(3, Math.ceil(arrowCap * 0.25)));

      if (this.arenaWave % 2 === 0) {
        this.CH.push({ x: 860, k: 'b', o: 0 });
      }
      soundEngine.sfx('chest');
      this.grantXp(Math.max(16, Math.round(clearBonus * 0.12)), this.P.x + 12, this.P.y - 68);
      this.Fx.push({
        x: this.P.x + 12,
        y: this.P.y - 95,
        s: lang === 'en' ? `+${clearBonus} Wave Clear` : `+${clearBonus} پاک‌سازی موج`,
        l: 90,
        col: '#ffe27a',
      });
      this.arenaWaveState = 'intermission';
      this.arenaWaveTimer = 150;
      this.bnT = 130;
      this.bnS =
        lang === 'en'
          ? `Wave ${this.arenaWave} Conquered! (+${clearBonus})`
          : `موج ${this.arenaWave} فتح شد! (+${clearBonus})`;
      this.emitHud();
    }
  }

  public replayIntro(): void {
    this.setPaused(false);
    this.gameMode = 'campaign';
    this.phase = 'start';
    this.introSeen = false;
    soundEngine.resetNarration();
    this.begin(false);
  }

  public travelToRegion(i: number): void {
    if (i > this.META.maxLV || i < 0 || i >= LEVELS.length) return;
    const lang = this.Q.lang ?? getLanguage();
    const lRegion = getLocalizedRegion(REGIONS[i], lang);
    const commit = () => {
      this.gameMode = 'campaign';
      this.setPaused(false);
      soundEngine.initAudio();
      soundEngine.musicOn();
      this.resetPlayer();
      this.loadLevel(i, true);
      this.P.ab = { ...this.META.abilities, ...(i >= 1 ? { bow: 1 } : {}) };
      if (i >= 1) this.META.abilities.bow = 1;
      this.P.x = 60;
      this.P.y = getGroundYAt(this.S, this.P.x + this.P.w * 0.5);
      this.P.hp = this.getMaxHp();
      this.P.ar = this.getMaxArrows();
      this.snapCameraToPlayer();
      this.hist = [];
      this.tr = [];
      this.phase = 'play';
      this.ban = 190;
      this.bnT = 220;
      this.bnS = lang === 'en' ? `Returned to ${lRegion.name}` : `بازگشت به ${lRegion.name}`;
      this.storyStage = i;
      this.storyMilestones = {};
      soundEngine.say(
        lang === 'en'
          ? `Returned to ${lRegion.name}. ${lRegion.chronicle}`
          : `بازگشت به ${lRegion.name}. ${lRegion.chronicle}`,
        'narrator',
        true
      );
      soundEngine.musicMode('game');
      this.emitHud();
    };
    if (this.transitionRunner) {
      this.transitionRunner(commit, lRegion.name);
    } else {
      commit();
    }
  }

  private startIntro(): void {
    const lang = this.Q.lang ?? getLanguage();
    const beats = getLocalizedIntroBeats(lang);
    soundEngine.initAudio();
    this.phase = 'intro';
    this.introT = this.tick;
    this.introTimeSec = 0;
    this.introBeatIdx = 0;
    this.introBeatWallStart = performance.now();
    this.introBeatMaxProgress = 0;
    this.introSeen = true;
    this.introF = 0;
    this.introSaid = {};
    this.introCued = {};
    soundEngine.resetNarration();
    soundEngine.musicMode('intro');
    if (beats[0]) {
      soundEngine.prefetch(beats[0].text, beats[0].speaker);
    }
    this.emitHud();
  }

  private endIntro(): void {
    soundEngine.resetNarration();
    this.resetPlayer();
    this.phase = 'play';
    soundEngine.musicMode('game');
    this.emitHud();
  }

  private resetPlayer(): void {
    const sb = this.getSkillBonuses();
    this.secondWindUsed = false;
    this.P = {
      x: 60,
      y: GY,
      w: 24,
      h: 50,
      vx: 0,
      vy: 0,
      hp: this.getMaxHp(),
      f: 1,
      g: true,
      cy: 6,
      jb: 0,
      dj: 1,
      ad: 1,
      dash: 0,
      dcd: 0,
      at: 0,
      al: 15,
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
      ar: this.getMaxArrows(),
      en: sb.startEnergyBonus,
      sg: 0,
      ab: { dash: 1, ...this.META.abilities },
      wp: 0,
      heavyCharge: 0,
      heavyStrike: 0,
      clingKind: null,
      clingIdx: -1,
      clingT: 0,
      clingAng: 0,
      clingAngVel: 0,
      clingCd: 0,
      wallCoyote: 0,
      lastWall: 0,
      crouch: false,
      crouchT: 0,
    };
    this.hist = [];
    this.farr = 100;
    this.lastSafePos = { x: 60, y: GY, lv: this.LV };
    this.prevValidPos = { x: 60, y: GY, lv: this.LV };
    this.stuckFrames = 0;
    this.stuckCheckX = 60;
    this.stuckCheckY = GY;
    this.dropThroughTicks = 0;
    this.dropThroughMaxY = -Infinity;
    this.passThroughTicks = 0;
    this.passThroughKind = 'down';
    this.inv = 0;
    this.Pt = [];
    this.debris = [];
    this.gh = [];
    this.tr = [];
    this.perfectDashAwarded = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.streakNoHitKills = 0;
    this.tookDamageThisLevel = false;
    this.tookDamageInBossFight = false;
    this.storyStage = -1;
    this.storyMilestones = {};
    this.lowHpWarn = 0;
    this.loadLevel(0, false);
    this.P.y = getGroundYAt(this.S, this.P.x + this.P.w * 0.5);
    this.snapCameraToPlayer();
  }

  private mkEnemy(ty: EnemyType, x: number, a: number, b: number, must?: number, spawnY?: number): EnemyEntity {
    const adv = this.isAdv();
    const diffHpMul = adv ? 1.22 : 0.85;
    const diffCwMul = adv ? 0.82 : 1.16;
    const df = Math.min(1, Math.pow((this.LV + x / this.LEN) / Math.max(1, LEVELS.length - 1), 0.7));
    const khanFactor =
      this.gameMode === 'arena'
        ? Math.max(0, Math.min(3.2, (this.arenaWave - 1) * 0.22))
        : this.LV === 0
          ? 0
          : 0.54 * this.LV + 0.11 * this.LV * this.LV;
    const hpMul = (1 + khanFactor) * diffHpMul;
    const groundY = typeof spawnY === 'number' ? spawnY : getGroundYAt(this.S, x + 14);
    const aiRole: 'vanguard' | 'flanker' | 'skirmisher' =
      ty === 'a' || ty === 'm' ? 'skirmisher' : ty === 'g' || ty === 'w' ? 'flanker' : 'vanguard';
    const e: EnemyEntity = {
      x,
      y: groundY,
      a,
      b,
      d: 1,
      hp: 4,
      hit: 0,
      t: 0,
      dead: 0,
      kb: 0,
      st: 0,
      fl: 0,
      cw: Math.round((34 + Math.round(48 * (1 - df))) * diffCwMul),
      df,
      shieldRaise: 0,
      shieldCd: Math.max(36, Math.round((105 - this.LV * 10) * diffCwMul)),
      comboReact: 0,
      retreatCd: 0,
      aiRole,
      flankCd: 30 + Math.round(Math.random() * 50),
      comboStep: 0,
      leapY: 0,
    };
    if (ty === 's') {
      e.hp = Math.max(2, Math.round((this.LV === 0 ? 4 : df > 0.35 ? 4.8 : 4.2) * hpMul));
    } else {
      e.ty = ty;
      const hpm: Record<string, number> = {
        b: Math.max(5, Math.round((9.0 + 2.4 * df) * hpMul)),
        w: Math.max(2, Math.round(3.8 * hpMul)),
        a: Math.max(2, Math.round(3.8 * hpMul)),
        g: Math.max(3, Math.round(4.6 * hpMul)),
        c: Math.max(4, Math.round(7.5 * hpMul)),
        k: Math.max(5, Math.round(9.2 * hpMul)),
        m: Math.max(3, Math.round(5.2 * hpMul)),
      };
      e.hp = hpm[ty] || Math.max(2, Math.round(4.2 * hpMul));
      if (ty === 'b') {
        e.tough = 1;
        e.ar = 1;
      }
      if (ty === 'k') {
        e.tough = 1;
        e.sh = 1;
      }
      if (ty === 'w') e.y = groundY - 120;
    }
    if (must) {
      e.must = 1;
      e.hp = Math.max(6, Math.round(15.5 * hpMul));
      e.tough = 1;
    }
    e.mhp = e.hp;
    return e;
  }

  private mkBoss(x: number, a: number, b: number, bt = 0): EnemyEntity {
    const bossHpByType: Record<number, number> = {
      0: 108,
      3: 145,
      4: 185,
      5: 225,
      1: 265,
      6: 315,
      2: 375,
    };
    const baseHp = bossHpByType[bt] ?? 185;
    const hp = Math.max(40, Math.round(baseHp * (this.isAdv() ? 1.32 : 0.82)));
    const gy = getGroundYAt(this.S, x + 14);
    return {
      x,
      y: gy,
      a,
      b,
      bt,
      d: -1,
      hp,
      mhp: hp,
      hit: 0,
      t: 0,
      dead: 0,
      kb: 0,
      st: 0,
      fl: 0,
      cw: this.isAdv() ? 42 : 62,
      big: 1,
      act: 0,
      mv: 0,
      cn: 0,
      must: 1,
      tough: 1,
      ballX: x - 42,
      ballY: gy - 54,
      ballAng: 0,
    };
  }

  private loadLevel(i: number, noSave = false): void {
    this.LV = i;
    this.secondWindUsed = false;
    prefetchPanoramaCluster(i);
    this.tookDamageThisLevel = false;
    this.tookDamageInBossFight = false;
    const l = LEVELS[i];
    soundEngine.setTheme(l.th);
    this.S = l.S.map((s) => [...s]);
    this.dropThroughTicks = 0;
    this.dropThroughMaxY = -Infinity;
    this.passThroughTicks = 0;
    this.passThroughKind = 'down';
    this.spikes = l.sp;
    this.cps = l.cps;
    this.LEN = l.len;
    this.E = l.en.map((a) => this.mkEnemy(a[0], a[1], a[2], a[3], a[4], a[5]));
    if (l.boss) this.E.push(this.mkBoss(l.boss[0], l.boss[1], l.boss[2], l.boss[3] || 0));
    this.alive = this.total = this.E.length;
    this.cp = 0;
    this.Rk = [];
    this.WV = [];
    this.ban = 200;
    this.CH = (l.ch || [])
      .filter((a) => a[1] !== 'h')
      .map((a) => ({ x: a[0], k: 'b', o: 0, y: a[2] }));
    this.WF = (l.ch || [])
      .filter((a) => a[1] === 'h')
      .map((a) => ({ x: a[0], y: a[2], u: 0 }));
    this.ropes = (l.ropes || []).map((r, rIdx) => {
      const p = r.phase ?? rIdx * 0.9;
      return {
        ...r,
        ang: Math.sin(p) * (r.swingAmp ?? 0.34),
        angVel: 0,
        swingPhase: p,
      };
    });
    this.pipes = (l.pipes || []).map((p) => ({ ...p }));
    this.ladders = (l.ladders || []).map((ld) => ({ ...ld }));
    this.quivers = (l.quivers || []).map((q, qIdx) => ({
      id: q.id || `qv-${i}-${qIdx}`,
      x: q.x,
      y: typeof q.y === 'number' ? q.y : getGroundYAt(this.S, q.x),
      arrows: Math.max(3, q.arrows ?? 6),
      collected: false,
    }));
    if (this.P) {
      this.P.clingKind = null;
      this.P.clingIdx = -1;
      this.P.clingCd = 0;
    }
    this.activeFountainCutscene = null;
    const lang = this.Q.lang ?? getLanguage();
    this.combatGates = (l.combatGates || []).map((g, gIdx) => {
      const gateY = getGroundYAt(this.S, g.x);
      const squad = this.E.filter(
        (e) =>
          !e.dead &&
          !e.big &&
          e.x >= g.arenaMinX - 45 &&
          e.x <= g.arenaMaxX + 45 &&
          Math.abs(e.y - gateY) < 155
      );
      squad.forEach((e, idx) => {
        e.guardianGateId = g.id;
        e.arenaMinX = g.arenaMinX + 8;
        e.arenaMaxX = g.arenaMaxX - 10;
        e.a = Math.max(e.a, e.arenaMinX);
        e.b = Math.min(e.b, e.arenaMaxX);
        e.x = Math.max(e.arenaMinX, Math.min(e.arenaMaxX - 28, e.x));
        if (!e.ty || e.ty === 'k') {
          e.aiRole = idx % 2 === 1 ? 'flanker' : 'vanguard';
        }
      });
      const rem = squad.length;
      return {
        ...g,
        y: gateY,
        w: 36,
        h: g.h ?? 220,
        title: getLocalizedCombatGateTitle(i, g.id, gIdx, g.title || 'دروازه نبرد', lang),
        totalEnemies: rem,
        remainingEnemies: rem,
        unlocked: rem === 0,
        unlockAnim: rem === 0 ? 1 : 0,
      };
    });
    this.DR = (l.dr || []).map((a) => ({
      s: [a[0], a[1], a[2], a[3]],
      tx: a[4],
      ty: a[5],
      o: 0,
    }));
    this.DR.forEach((d) => this.S.push(d.s));
    if (i >= 1 && this.P) {
      this.P.ab.bow = 1;
      this.META.abilities.bow = 1;
    }
    this.AB = (l.ab || [])
      .filter((a) => !this.P.ab[a[2]])
      .map((a) => ({ x: a[0], y: a[1], k: a[2] }));
    this.bowAiming = false;
    this.bowPendingRelease = false;
    this.AR = [];
    this.EA = [];
    this.Orb = [];
    this.Fx = [];
    // Reduced savepoints (1-2 sparse mid-level hearths per Khan), snapped to trap-free flat ground
    const candidateCps = l.cps.slice(1);
    const sparseCps =
      candidateCps.length >= 5
        ? [
            candidateCps[Math.floor(candidateCps.length * 0.42)],
            candidateCps[Math.floor(candidateCps.length * 0.78)],
          ]
        : candidateCps.length >= 2
          ? [candidateCps[Math.floor(candidateCps.length * 0.5)]]
          : candidateCps;
    this.SV = [];
    this.secretChests = (l.secrets || []).map((sz) => {
      const already = (this.META.collectedSecretRelics ?? []).includes(sz.relicId);
      return {
        ...sz,
        opened: already,
        openAnim: already ? 1 : 0,
        modalTriggered: already,
        discoveredTremorPlayed: already,
      };
    });
    this.activeSecretRelic = null;
    this.secretProximity = 0;
    this.secretHintLabel = null;
    this.wallFlames = l.fw ? [...l.fw] : [];
    this.flameWheels = l.fr ? [...l.fr] : [];
    this.groundBlades = l.gb ? l.gb.map((g) => ({ ...g })) : [];
    this.crumblingPlatforms = (l.cr || []).map((c) => ({
      x: c.x,
      y: c.y,
      w: c.w,
      h: c.h ?? 22,
      delay: c.delay ?? 38,
      respawn: c.respawn ?? 185,
      state: 'solid',
      timer: 0,
    }));
    this.wallDarts = l.wd ? l.wd.map((w) => ({ ...w })) : [];
    this.debris = [];
    this.breakableWalls = (l.bw || []).map((b, bIdx) => {
      const collider = [b.x, b.y, b.w, b.h];
      this.S.push(collider);
      return {
        ...b,
        broken: false,
        flash: 0,
        shake: 0,
        stage: 0,
        maxHp: Math.max(1, b.hp),
        seed: (i + 1) * 131 + bIdx * 47,
        collider,
      };
    });
    this.collapsibleColumns = (l.cc || []).map((c) => ({
      ...c,
      collapsed: false,
      collapseProgress: 0,
      flash: 0,
      shake: 0,
      maxHp: c.hp,
    }));
    const puzDef = getLocalizedPuzzle(getPuzzleForLevel(i), lang);
    this.puzzleGate =
      typeof l.puzzleX === 'number'
        ? {
            levelIndex: i,
            x: l.puzzleX,
            title: puzDef.title,
            difficultyLabel: puzDef.difficultyLabel,
            solved: (this.META.solvedPuzzles ?? []).includes(i),
          }
        : null;
    this.activePuzzleLevel = null;
    this.puzzleSuppression = false;
    this.worldShards = ANCIENT_SHARDS.filter((s) => s.levelIndex === i).map((s) => {
      const groundY = getGroundYAt(this.S, s.x);
      let bestSurfY = groundY;
      let bestDist = Math.abs(groundY - 34 - s.y);
      for (const sol of this.S) {
        if (sol[1] <= GY + 10 && s.x >= sol[0] + 10 && s.x <= sol[0] + sol[2] - 10) {
          const d = Math.abs(sol[1] - 34 - s.y);
          if (d < bestDist) {
            bestDist = d;
            bestSurfY = sol[1];
          }
        }
      }
      return {
        ...s,
        name: getLocalizedShardName(s.id, s.name, lang),
        y: Math.min(bestSurfY - 34, groundY - 34),
        collected: this.META.collectedShardIds.includes(s.id),
      };
    });
    this.shockwaves = [];
    this.storyBeams = [];
    this.simurghWaves = [];
    this.torches = (l.torches || []).map((t) => ({ ...t }));
    this.lightningHazards = (l.lightning || []).map((lt, idx) => ({
      x: lt.x,
      period: lt.period ?? 210,
      offset: lt.offset ?? idx * 55,
      radius: lt.radius ?? lt.width ?? 46,
      width: lt.width ?? lt.radius ?? 46,
      topY: lt.topY,
      groundY: lt.groundY,
      strikeT: 0,
      hitPlayer: false,
    }));
    const collectedOrbSet = new Set(this.META.collectedOrbIds ?? []);
    this.worldLightOrbs = (l.orbs || []).map((o) => ({
      id: o.id,
      levelIndex: i,
      x: o.x,
      y: o.y,
      amount: o.value ?? 1,
      collected: collectedOrbSet.has(o.id),
      bobOffset: Math.random() * Math.PI * 2,
    }));
    this.activeDialogue = null;
    this.dialogueState = 'IDLE';
    this.nearbyInteraction = null;
    this.stuckFrames = 0;
    this.lastSafePos = {
      x: 60,
      y: getGroundYAt(this.S, 72),
      lv: i,
    };
    this.prevValidPos = { ...this.lastSafePos };

    // Spawn NPCs snapped safely onto level ground
    this.npcs = NPC_PLACEMENTS.filter((n) => n.levelIndex === i).map((n) => ({
      id: n.id,
      characterId: n.characterId,
      x: this.snapToGroundX(n.x),
      encounterId: n.encounterId,
      questId: n.questId,
      talked: this.META.completedDialogues.includes(n.encounterId),
      mood: DIALOGUE_NODES[n.encounterId]?.mood || 'calm',
    }));
    for (const st of STONES_OF_LORE) {
      if (st.levelIndex === i && st.questId && this.discoveredSet.has(st.id)) {
        const cur = this.META.questStatus[st.questId];
        if (!cur || cur === 'locked') {
          this.META.questStatus[st.questId] = 'active';
          this.META.questProgress[st.questId] = this.META.questProgress[st.questId] ?? 0;
        }
      }
    }
    this.refreshWorldRelics();
    this.SV = sparseCps.map((c) => ({ x: this.findSafeSavepointX(i, c + 100), on: 0 }));
    this.buildReactiveProps(i);
    this.syncLevelArtForCurrentScene(i);
    this.weather.reset(i, this.Q.parts);
    this.trialEvent = this.createTrialEventForLevel(i);
    this.bossVictory = null;
    if (this.hasBlessing('blessing-lut-gem') && this.P) {
      this.P.en = Math.max(this.P.en, 20);
    }
    if (i === 6 && this.gameMode === 'campaign') {
      const flags = this.META.storyFlags ?? [];
      const allySupportFlags = [
        'saved-persepolis-captives',
        'rescued-hyrcanian-caravan',
        'redeemed-pasargadae-knight',
        'extracted-ecbatana-blueprint',
      ].filter((f) => flags.includes(f));
      if (allySupportFlags.length > 0) {
        const mult = Math.max(0.76, 1 - allySupportFlags.length * 0.055);
        for (const e of this.E) {
          if (e.big && !e.dead) {
            e.hp = Math.max(24, Math.round(e.hp * mult));
          }
        }
        if (this.P) {
          this.P.en = Math.min(100, this.P.en + allySupportFlags.length * 10);
        }
      }
    }

    if (!noSave) {
      this.saveAt(60);
      if (this.phase !== 'start' && this.phase !== 'intro') {
        this.storyStage = i;
        this.storyMilestones = {};
        this.lowHpWarn = 0;
        const beat = getLocalizedLevelStoryBeats(i, lang)?.[0];
        if (beat) soundEngine.say(beat, 'narrator');
      }
    }
    this.emitHud();
  }

  private findSafeSavepointX(levelIndex: number, preferredX: number): number {
    const l = LEVELS[levelIndex];
    const isSafe = (cand: number): boolean => {
      if (cand < 140 || cand > this.LEN - 1350) return false;
      if (
        !hasWalkableGroundAt(this.S, cand - 26) ||
        !hasWalkableGroundAt(this.S, cand) ||
        !hasWalkableGroundAt(this.S, cand + 26)
      ) {
        return false;
      }
      const gy = getGroundYAt(this.S, cand);
      if (
        Math.abs(getGroundYAt(this.S, cand - 26) - gy) > 2 ||
        Math.abs(getGroundYAt(this.S, cand + 26) - gy) > 2
      ) {
        return false;
      }
      if (this.isAABBEmbedded(cand - 12, gy, 24, 52) || this.hasInternalWallIntrusion(cand - 12, gy, 24, 52)) {
        return false;
      }
      if (this.spikes.some(([sx, sw]) => cand + 28 > sx - 88 && cand - 28 < sx + sw + 88)) return false;
      if (
        this.groundBlades.some(
          (g) =>
            Math.abs((g.y ?? getGroundYAt(this.S, g.x + g.w * 0.5)) - gy) < 60 &&
            Math.abs(g.x + g.w * 0.5 - cand) < 110
        )
      ) {
        return false;
      }
      if ((l?.fj || []).some(([fx]) => Math.abs(fx - cand) < 105 && Math.abs(getGroundYAt(this.S, fx) - gy) < 60)) {
        return false;
      }
      if (
        this.wallFlames.some(
          (f) => Math.abs(f.y - (gy - 40)) < 50 && Math.abs(f.x - cand) < f.range + 45
        )
      ) {
        return false;
      }
      if (
        this.wallDarts.some(
          (w) => Math.abs(w.y - (gy - 34)) < 45 && Math.abs(w.x - cand) < 190
        )
      ) {
        return false;
      }
      if (this.E.some((e) => !e.big && Math.abs(e.y - gy) < 65 && cand >= e.a - 75 && cand <= e.b + 75)) {
        return false;
      }
      if (this.WF.some((w) => Math.abs(w.x - cand) < 105)) return false;
      if (this.CH.some((c) => Math.abs(c.x - cand) < 100 && Math.abs((c.y ?? gy) - gy) < 65)) return false;
      if (this.AB.some((a) => Math.abs(a.x - cand) < 100 && Math.abs(a.y - gy) < 65)) return false;
      if (this.npcs.some((n) => Math.abs(n.x - cand) < 110)) return false;
      if (this.relics.some((r) => Math.abs(r.x - cand) < 110)) return false;
      if (STONES_OF_LORE.some((st) => st.levelIndex === levelIndex && !st.floating && Math.abs(st.x - cand) < 110)) {
        return false;
      }
      if (this.puzzleGate && Math.abs(this.puzzleGate.x - cand) < 130) return false;
      if (this.SV.some((s) => Math.abs(s.x - cand) < 220)) return false;
      return true;
    };

    const start = Math.round(preferredX);
    if (isSafe(start)) return start;
    for (let delta = 16; delta <= 640; delta += 16) {
      if (isSafe(start + delta)) return start + delta;
      if (isSafe(start - delta)) return start - delta;
    }
    return start;
  }

  private syncLevelArtForCurrentScene(biomeIndex: number): void {
    const l = LEVELS[biomeIndex];
    const avoidZones: LevelArtAvoidZone[] = [];
    const addAvoid = (x: number, pad: number, y?: number) => {
      if (Number.isFinite(x)) avoidZones.push({ x, pad, y });
    };
    if (l?.ax) addAvoid(l.ax, 120);
    for (const n of this.npcs) addAvoid(n.x, 85);
    for (const r of this.relics) addAvoid(r.x, 85);
    for (const s of this.SV) addAvoid(s.x, 100);
    for (const w of this.WF) addAvoid(w.x, 115, w.y);
    for (const c of this.CH) addAvoid(c.x, 80, c.y);
    for (const sc of this.secretChests) {
      addAvoid(sc.entranceX, 85, sc.entranceY);
      addAvoid(sc.chestX, 85, sc.chestY);
    }
    for (const sh of this.worldShards) addAvoid(sh.x, 75, sh.y);
    for (const d of this.DR) addAvoid(d.s[0] + d.s[2] * 0.5, 90, d.s[1] + d.s[3]);
    for (const bw of this.breakableWalls) addAvoid(bw.x + bw.w * 0.5, 90, bw.y + bw.h);
    for (const cc of this.collapsibleColumns) addAvoid(cc.x + cc.w * 0.5, 95, cc.y + cc.h);
    for (const cg of this.combatGates) addAvoid(cg.x, 95, cg.y);
    if (this.puzzleGate) addAvoid(this.puzzleGate.x + 40, 115);
    for (const rp of this.reactiveProps) addAvoid(rp.x, rp.w * 0.5 + 75, rp.y);
    for (const st of STONES_OF_LORE) {
      if (st.levelIndex === biomeIndex && !st.floating) addAvoid(st.x, 90);
    }
    this.renderer.syncLevelArt(biomeIndex, this.S, this.LEN, avoidZones);
  }

  private getBiomeDebrisMaterial(levelIndex = this.LV): DebrisMaterial {
    const th = LEVELS[levelIndex]?.th ?? 0;
    if (th === 1) return 'alborz_ice';
    if (th === 2) return 'hyrcanian_wood';
    if (th === 3) return 'lut_sandstone';
    if (th === 4) return 'damavand_basalt';
    if (th === 5) return 'pasargadae_marble';
    if (th === 6) return 'ecbatana_glazed';
    return 'persepolis_stone';
  }

  private getMaxDebrisBudget(): number {
    const base =
      this.isCoarseViewport || this.Q.q === 'low'
        ? 56
        : this.Q.q === 'med'
          ? 84
          : 112;
    return Math.max(24, Math.round(base * this.adaptivePerfScale));
  }

  private getMaxParticleBudget(): number {
    const pMult = Math.max(0.4, Math.min(1.6, Number(this.Q.parts) || 1));
    const tierCap = this.isCoarseViewport
      ? 85
      : this.Q.q === 'low'
        ? 125
        : this.Q.q === 'med'
          ? 210
          : 310;
    return Math.max(36, Math.round(tierCap * Math.min(1.15, pMult) * this.adaptivePerfScale));
  }

  private spawnBiomeDebris(
    cx: number,
    cy: number,
    count: number,
    material: DebrisMaterial,
    impulseX = 0,
    power = 1,
    element: ReactiveDamageElement = 'stone'
  ): void {
    const pMult = Math.max(0.5, Math.min(1.25, Number(this.Q.parts) || 1));
    const perfScale = this.isCoarseViewport ? Math.min(0.8, this.adaptivePerfScale) : this.adaptivePerfScale;
    const total = Math.max(2, Math.round(count * pMult * perfScale));
    const maxDebris = this.getMaxDebrisBudget();
    const palettes: Record<
      DebrisMaterial,
      { colors: string[]; shade: string; edge: string; glow?: string; shapes: Array<'slab' | 'shard' | 'splinter' | 'block'> }
    > = {
      persepolis_stone: {
        colors: ['#d8bc86', '#b78b4b', '#8d6c45', '#274896'],
        shade: '#5a3f24',
        edge: '#f4deb2',
        shapes: ['slab', 'block', 'shard'],
      },
      alborz_ice: {
        colors: ['#d6f6ff', '#9be2ff', '#62a9d8'],
        shade: '#305780',
        edge: '#ffffff',
        glow: 'rgba(145, 232, 255, 0.45)',
        shapes: ['shard', 'shard', 'slab'],
      },
      hyrcanian_wood: {
        colors: ['#6b4226', '#4a2d18', '#52803e', '#8c5a32'],
        shade: '#2a180d',
        edge: '#a67b48',
        shapes: ['splinter', 'splinter', 'block'],
      },
      lut_sandstone: {
        colors: ['#dfa96c', '#b97c46', '#9a5e32'],
        shade: '#593319',
        edge: '#f8d29c',
        shapes: ['slab', 'block', 'shard'],
      },
      damavand_basalt: {
        colors: ['#34202a', '#4a2a36', '#21131b'],
        shade: '#140a10',
        edge: '#ff7b32',
        glow: 'rgba(255, 110, 32, 0.55)',
        shapes: ['shard', 'block', 'slab'],
      },
      pasargadae_marble: {
        colors: ['#eee2cb', '#cbb894', '#29578c'],
        shade: '#6e5e48',
        edge: '#fff8ea',
        shapes: ['slab', 'block', 'shard'],
      },
      ecbatana_glazed: {
        colors: ['#32889c', '#e6bd56', '#724698', '#40a8b8'],
        shade: '#23163b',
        edge: '#ffeaa0',
        glow: 'rgba(130, 235, 255, 0.35)',
        shapes: ['shard', 'slab', 'block'],
      },
      crystal: {
        colors: ['#bfe8ff', '#7fd0ff', '#ffffff'],
        shade: '#386e9c',
        edge: '#ffffff',
        glow: 'rgba(128, 224, 255, 0.55)',
        shapes: ['shard', 'shard'],
      },
    };
    const pal = palettes[material];
    const elGlow =
      element === 'fire'
        ? 'rgba(255, 120, 40, 0.5)'
        : element === 'frost'
          ? 'rgba(140, 230, 255, 0.5)'
          : element === 'void'
            ? 'rgba(195, 105, 255, 0.5)'
            : pal.glow;

    for (let i = 0; i < total; i++) {
      let chunk: DebrisChunk | undefined;
      if (this.debris.length >= maxDebris) {
        // O(1) recycle oldest/head slot by swapping with tail instead of Array.shift()
        chunk = this.debris[0];
        this.debris[0] = this.debris[this.debris.length - 1];
        this.debris.pop();
      } else {
        chunk = this.debrisPool.pop();
      }
      const spreadAngle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 0.85;
      const spd = (2.4 + Math.random() * 5.2) * power;
      const shape = pal.shapes[i % pal.shapes.length];
      const w = shape === 'splinter' ? 12 + Math.random() * 10 : shape === 'slab' ? 10 + Math.random() * 11 : 7 + Math.random() * 7;
      const h = shape === 'splinter' ? 4 + Math.random() * 3 : shape === 'slab' ? 6 + Math.random() * 6 : 6 + Math.random() * 7;
      const maxLife = 110 + Math.floor(Math.random() * 65);
      const x = cx + (Math.random() - 0.5) * 26;
      const y = cy + (Math.random() - 0.5) * 28;
      const vx = Math.cos(spreadAngle) * spd + impulseX * (0.45 + Math.random() * 0.55);
      const vy = Math.sin(spreadAngle) * spd - (1.2 + Math.random() * 2.5) * power;
      const rot = Math.random() * Math.PI * 2;
      const vRot = (Math.random() - 0.5) * 0.38;
      const color = pal.colors[i % pal.colors.length];
      const seed = (Math.random() * 1000) | 0;

      if (chunk) {
        chunk.x = x;
        chunk.y = y;
        chunk.vx = vx;
        chunk.vy = vy;
        chunk.rot = rot;
        chunk.vRot = vRot;
        chunk.w = w;
        chunk.h = h;
        chunk.shape = shape;
        chunk.color = color;
        chunk.shadeColor = pal.shade;
        chunk.edgeColor = pal.edge;
        chunk.glowColor = elGlow;
        chunk.material = material;
        chunk.life = maxLife;
        chunk.maxLife = maxLife;
        chunk.bounces = 0;
        chunk.settled = false;
        chunk.seed = seed;
        this.debris.push(chunk);
      } else {
        this.debris.push({
          x,
          y,
          vx,
          vy,
          rot,
          vRot,
          w,
          h,
          shape,
          color,
          shadeColor: pal.shade,
          edgeColor: pal.edge,
          glowColor: elGlow,
          material,
          life: maxLife,
          maxLife,
          bounces: 0,
          settled: false,
          seed,
        });
      }
    }
  }

  private buildReactiveProps(levelIndex: number): void {
    const l = LEVELS[levelIndex];
    const th = l?.th || 0;
    const themeKinds: ReactivePropKind[] =
      th === 0
        ? ['persepolis_column', 'relief_wall', 'royal_arch_banner']
        : th === 1
          ? ['ice_obelisk', 'frost_column']
          : th === 2
            ? ['hyrcanian_trunk', 'vine_totem']
            : th === 3
              ? ['kalut_pillar', 'adobe_wall']
              : th === 4
                ? ['obsidian_pillar', 'basalt_wall']
                : th === 5
                  ? ['pasargadae_column', 'relief_wall', 'royal_arch_banner']
                  : ['ecbatana_column', 'royal_arch_banner', 'relief_wall'];

    const props: ReactivePropState[] = [];
    const grounds = this.S.filter((s) => s.length === 4 && s[3] >= 80 && s[2] >= 220);

    const isClearSpot = (px: number, terraceY: number): boolean => {
      if (px < 540 || px > this.LEN - 130) return false;
      if (Math.abs(getGroundYAt(this.S, px) - terraceY) > 3) return false;
      if (Math.abs(px - (l?.ax || this.LEN)) < 120) return false;
      if (this.spikes.some(([sx, sw]) => px > sx - 42 && px < sx + sw + 42)) return false;
      if (this.npcs.some((n) => Math.abs(px - n.x) < 80)) return false;
      if (this.relics.some((r) => Math.abs(px - r.x) < 80)) return false;
      if (this.SV.some((s) => Math.abs(px - s.x) < 95)) return false;
      if (this.WF.some((w) => Math.abs(px - w.x) < 105)) return false;
      if (this.CH.some((c) => Math.abs(px - c.x) < 85 && Math.abs((c.y ?? terraceY) - terraceY) < 75)) return false;
      if (this.worldShards.some((sh) => Math.abs(px - sh.x) < 85 && Math.abs(sh.y - terraceY) < 95)) return false;
      if (this.breakableWalls.some((bw) => Math.abs(px - (bw.x + bw.w * 0.5)) < 90)) return false;
      if (this.collapsibleColumns.some((cc) => Math.abs(px - (cc.x + cc.w * 0.5)) < 95)) return false;
      if (STONES_OF_LORE.some((st) => st.levelIndex === levelIndex && !st.floating && Math.abs(px - st.x) < 95)) {
        return false;
      }
      if (props.some((p) => Math.abs(px - p.x) < 340)) return false;
      return true;
    };

    const addProp = (px: number, py: number, kind: ReactivePropKind, idxSeed: number) => {
      const dims: Record<ReactivePropKind, { w: number; h: number; hp: number }> = {
        persepolis_column: { w: 42, h: 204, hp: 3 },
        pasargadae_column: { w: 40, h: 192, hp: 3 },
        ecbatana_column: { w: 42, h: 200, hp: 3 },
        relief_wall: { w: 80, h: 136, hp: 4 },
        royal_arch_banner: { w: 94, h: 174, hp: 3 },
        ice_obelisk: { w: 46, h: 188, hp: 3 },
        frost_column: { w: 42, h: 196, hp: 3 },
        hyrcanian_trunk: { w: 48, h: 184, hp: 3 },
        vine_totem: { w: 54, h: 154, hp: 3 },
        kalut_pillar: { w: 52, h: 182, hp: 3 },
        adobe_wall: { w: 82, h: 132, hp: 4 },
        obsidian_pillar: { w: 48, h: 196, hp: 4 },
        basalt_wall: { w: 80, h: 140, hp: 4 },
      };
      const d = dims[kind];
      props.push({
        id: `rp-${levelIndex}-${props.length}`,
        kind,
        x: px,
        y: py,
        w: d.w,
        h: d.h,
        hp: d.hp,
        maxHp: d.hp,
        stage: 0,
        flash: 0,
        shake: 0,
        element: 'stone',
        seed: idxSeed * 97 + levelIndex * 31,
      });
    };

    // Prioritize tactical arena columns near combat/boss zones so shattering them rewards combat timing
    if (l?.boss) {
      const [, ba, bb] = l.boss;
      const span = bb - ba;
      const count = span > 550 ? 3 : 2;
      for (let k = 0; k < count; k++) {
        const px = ba + Math.round(((k + 0.65) / count) * span);
        const py = getGroundYAt(this.S, px);
        if (isClearSpot(px, py)) {
          addProp(px, py, themeKinds[k % themeKinds.length], k + 100);
        }
      }
    }

    // Populate tactical shatter-pillars along combat corridors (skipping starting courtyard)
    let idx = 0;
    for (const g of grounds) {
      const startX = g[0] + 135;
      const endX = g[0] + g[2] - 135;
      for (let px = startX; px <= endX; px += 410) {
        const jitter = ((idx * 53 + levelIndex * 29) % 54) - 27;
        const candX = Math.max(g[0] + 85, Math.min(g[0] + g[2] - 85, px + jitter));
        if (isClearSpot(candX, g[1])) {
          addProp(candX, g[1], themeKinds[idx % themeKinds.length], idx);
        }
        idx++;
      }
    }

    this.reactiveProps = props.sort((a, b) => a.x - b.x);
  }

  private damageReactiveProps(
    cx: number,
    cy: number,
    radiusX: number,
    radiusY: number,
    dmg: number,
    element: ReactiveDamageElement = 'stone'
  ): void {
    const debrisColor = (el: ReactiveDamageElement, kind: ReactivePropKind) => {
      if (el === 'fire') return '#ff9642';
      if (el === 'frost') return '#b8ecff';
      if (el === 'void') return '#cf88ff';
      if (kind === 'ice_obelisk' || kind === 'frost_column') return '#c5efff';
      if (kind === 'hyrcanian_trunk' || kind === 'vine_totem') return '#7a5230';
      if (kind === 'kalut_pillar' || kind === 'adobe_wall') return '#d89f62';
      if (kind === 'obsidian_pillar' || kind === 'basalt_wall') return '#745468';
      return '#dcc292';
    };
    const matForKind = (kind: ReactivePropKind): DebrisMaterial => {
      if (kind === 'ice_obelisk' || kind === 'frost_column') return 'alborz_ice';
      if (kind === 'hyrcanian_trunk' || kind === 'vine_totem') return 'hyrcanian_wood';
      if (kind === 'kalut_pillar' || kind === 'adobe_wall') return 'lut_sandstone';
      if (kind === 'obsidian_pillar' || kind === 'basalt_wall') return 'damavand_basalt';
      if (kind === 'pasargadae_column') return 'pasargadae_marble';
      if (kind === 'ecbatana_column') return 'ecbatana_glazed';
      return this.getBiomeDebrisMaterial();
    };

    for (const p of this.reactiveProps) {
      const overlapsX = Math.abs(cx - p.x) <= p.w * 0.5 + radiusX;
      const topY = p.stage === 3 ? p.y - p.h * 0.45 : p.y - p.h;
      const overlapsY = cy >= topY - radiusY && cy <= p.y + radiusY;
      if (!overlapsX || !overlapsY) continue;

      if (p.stage >= 3) {
        if (p.shake < 2) {
          p.shake = 3;
          this.sp(p.x, p.y - 26, 4, debrisColor(element, p.kind), 3, 16, 0.2, element === 'stone' ? 0 : 1);
        }
        continue;
      }

      const prevStage = p.stage;
      p.hp = Math.max(0, p.hp - dmg);
      p.flash = 7;
      p.shake = Math.min(10, Math.max(p.shake, 4 + dmg * 1.4));
      p.element = element;

      const ratio = p.hp / Math.max(1, p.maxHp);
      p.stage = ratio <= 0 ? 3 : ratio <= 0.45 ? 2 : ratio < 1 ? 1 : 0;

      const hitY = Math.max(p.y - p.h + 18, Math.min(p.y - 16, cy));
      const chipCol = debrisColor(element, p.kind);
      const mat = matForKind(p.kind);
      this.sp(p.x + (Math.random() - 0.5) * p.w * 0.6, hitY, 7, chipCol, 4.5, 22, 0.22, element === 'stone' ? 0 : 1);
      this.spawnBiomeDebris(p.x, hitY, 4, mat, Math.sign(p.x - cx) * 1.6, 0.85, element);

      if (p.stage > prevStage) {
        this.sp(p.x, p.y - p.h * (p.stage === 3 ? 0.55 : 0.45), p.stage === 3 ? 22 : 12, chipCol, 6.5, 32, 0.25);
        this.spawnBiomeDebris(
          p.x,
          p.y - p.h * (p.stage === 3 ? 0.52 : 0.42),
          p.stage === 3 ? 16 : 7,
          mat,
          Math.sign(p.x - cx) * 2.2,
          p.stage === 3 ? 1.35 : 0.95,
          element
        );
        if (element !== 'stone') {
          this.sp(p.x, p.y - p.h * 0.45, 10, chipCol, 5.5, 26, 0.08, 1);
        }
        this.weather.applyImpulse(p.x, p.y - p.h * 0.45, this.cam, 155, 2.6);
        this.triggerShake(p.stage === 3 ? 8 : 2.8, this.P?.f ?? 0, p.stage === 3 ? 0.55 : 0.2);
        if (p.stage === 3) {
          this.spawnShockwave(p.x, p.y - 34, 165, '#ffe27a', 26, 4);
          this.addScore(45);
          if (this.P) {
            const lang = this.Q.lang ?? getLanguage();
            this.P.en = Math.min(100, this.P.en + 25);
            let rewardMsg = lang === 'en' ? '+25 Energy' : '+۲۵ نیرو';
            if (this.P.hp < this.getMaxHp()) {
              this.P.hp = Math.min(this.getMaxHp(), this.P.hp + 1);
              rewardMsg += lang === 'en' ? ' · +1 HP' : ' · +۱ جان';
            }
            this.Fx.push({ x: p.x, y: p.y - 68, s: rewardMsg, l: 55, col: '#9ef0b0' });
          }
          for (const e of this.E) {
            if (!e.dead && Math.abs(e.x + 14 - p.x) < 165 && Math.abs(e.y - p.y) < 105) {
              this.hitE(e, 3, Math.sign(e.x + 14 - p.x) || 1, 13, true);
              if (!e.dead && !e.big) {
                e.st = 4;
                e.t = 0;
              }
              const lang = this.Q.lang ?? getLanguage();
              this.Fx.push({
                x: e.x + 14,
                y: e.y - 84,
                s: lang === 'en' ? 'Crushing debris! -3' : 'آوار کوبنده! -۳',
                l: 42,
                col: '#ffe27a',
              });
            }
          }
          this.emitHud();
        }
      }
    }
  }

  private damageBreakableWalls(
    cx: number,
    cy: number,
    radiusX: number,
    radiusY: number,
    dmg: number,
    hitSource: 'melee' | 'dash' | 'bow' | 'heavy' | 'boom',
    element: ReactiveDamageElement = 'stone'
  ): boolean {
    let hitAny = false;
    const lang = this.Q.lang ?? getLanguage();
    const mat = this.getBiomeDebrisMaterial();

    for (const bw of this.breakableWalls) {
      if (bw.broken) continue;
      if (!this.ov(cx - radiusX, cy - radiusY, radiusX * 2, radiusY * 2, [bw.x, bw.y, bw.w, bw.h])) {
        continue;
      }
      hitAny = true;
      let effDmg = dmg;
      if (bw.kind === 'dash' && hitSource === 'dash') effDmg = Math.max(dmg, 2);
      else if (bw.kind === 'bow' && hitSource === 'bow') effDmg = Math.max(dmg, 2);
      else if ((bw.kind === 'heavy' || bw.kind === 'stone_door') && (hitSource === 'heavy' || hitSource === 'boom' || this.P?.wp === 1)) {
        effDmg = Math.max(dmg, 2);
      }

      const prevStage = bw.stage;
      bw.hp = Math.max(0, bw.hp - effDmg);
      bw.flash = 8;
      bw.shake = 7;
      const ratio = bw.hp / Math.max(1, bw.maxHp);
      bw.stage = ratio <= 0 ? 3 : ratio <= 0.45 ? 2 : 1;

      const hitX = bw.x + bw.w * 0.5;
      const hitY = Math.max(bw.y + 18, Math.min(bw.y + bw.h - 18, cy));
      const pushDir = Math.sign(hitX - cx) || this.P?.f || 1;
      soundEngine.sfx('hit2');
      this.triggerShake(3.2, pushDir * 0.5, 0.2);
      this.sp(hitX, hitY, 10, '#dfc492', 5.5, 22, 0.16, 0);
      this.spawnBiomeDebris(hitX, hitY, bw.stage > prevStage ? 8 : 5, mat, pushDir * 2.1, 0.95, element);

      if (bw.hp <= 0) {
        bw.broken = true;
        bw.stage = 3;
        if (bw.collider) {
          const idx = this.S.indexOf(bw.collider);
          if (idx >= 0) this.S.splice(idx, 1);
        }
        soundEngine.sfx('boom');
        this.triggerShake(9.5, pushDir * 0.7, 0.6);
        this.hs = Math.max(this.hs, 4);
        this.spawnShockwave(hitX, bw.y + bw.h * 0.5, 165, '#ffe27a', 30, 5);
        this.spawnBiomeDebris(hitX, bw.y + bw.h * 0.45, 22, mat, pushDir * 3.2, 1.4, element);
        this.weather.applyImpulse(hitX, bw.y + bw.h * 0.5, this.cam, 180, 3.2);
        this.META.shards += 1;
        this.addScore(75);
        this.grantXp(15, hitX, bw.y + 12);
        const stats = this.ensureStats();
        stats.brokenWalls++;
        this.saveMeta();
        this.award('first-wall-break', lang === 'en' ? 'Gatebreaker' : 'درهم‌شکن دروازه‌ها');
        if (stats.brokenWalls >= 3) {
          this.award('wall-breaker-3');
        }
        if (this.gameMode !== 'arena') {
          this.advanceQuestProgress('walls', 1);
        }
        this.Fx.push({
          x: hitX,
          y: bw.y + bw.h * 0.35,
          s: getLocalizedBreakableWallLabel(this.LV, bw.opensWayLabel, lang),
          l: 85,
          col: '#ffe27a',
        });
        this.emitHud();
      }
    }
    return hitAny;
  }

  private damageCollapsibleColumns(cx: number, cy: number, radiusX: number, radiusY: number, dmg: number): void {
    const lang = this.Q.lang ?? getLanguage();
    const mat = this.getBiomeDebrisMaterial();
    for (const cc of this.collapsibleColumns) {
      if (cc.collapsed) continue;
      if (!this.ov(cx - radiusX, cy - radiusY, radiusX * 2, radiusY * 2, [cc.x, cc.y, cc.w, cc.h])) {
        continue;
      }
      cc.hp -= dmg;
      cc.flash = 9;
      cc.shake = 7;
      this.triggerShake(3.2, this.P?.f ?? 0, 0.2);
      soundEngine.sfx('hit2');
      const midY = Math.max(cc.y + 20, Math.min(cc.y + cc.h - 20, cy));
      this.sp(cc.x + cc.w * 0.5, midY, 12, '#e8cf9b', 6, 22, 0.14, 0);
      this.spawnBiomeDebris(cc.x + cc.w * 0.5, midY, 6, mat, cc.fallDir * 1.6, 0.9);

      if (cc.hp <= 0) {
        cc.collapsed = true;
        cc.collapseProgress = 0;
        this.triggerShake(4.2, cc.fallDir * 0.4, 0.25);
        this.hs = Math.max(this.hs, 3);
        soundEngine.sfx('arrow_stone');
        this.sp(cc.x + cc.w * 0.5, cc.y + cc.h - 14, 18, '#dcc08a', 6, 22, 0.14, 0);
        this.spawnBiomeDebris(cc.x + cc.w * 0.5, cc.y + cc.h - 16, 16, mat, cc.fallDir * 2.5, 1.25);
        this.Fx.push({
          x: cc.x + cc.w * 0.5,
          y: cc.y + cc.h * 0.45,
          s: getLocalizedColumnOpensWay(this.LV, cc.opensWayLabel || 'ستون فرو ریخت و راه باز شد!', lang),
          l: 95,
          col: '#ffe27a',
        });
        this.META.shards += 1;
        const stats = this.ensureStats();
        stats.brokenWalls++;
        this.saveMeta();
        this.award('first-wall-break', lang === 'en' ? 'Ancient Bridge Engineer' : 'مهندس پل‌های کهن');
        if (stats.brokenWalls >= 3) {
          this.award('wall-breaker-3');
        }
        if (this.gameMode !== 'arena') {
          this.advanceQuestProgress('walls', 1);
        }
        this.emitHud();
      }
    }
  }

  private snapToGroundX(targetX: number): number {
    const grounds = this.S.filter((s) => s.length === 4 && s[3] >= 80 && s[2] > 180);
    for (const g of grounds) {
      if (targetX >= g[0] + 45 && targetX <= g[0] + g[2] - 45) return targetX;
    }
    let bestX = 180;
    let bestDist = Infinity;
    for (const g of grounds) {
      const clamped = Math.max(g[0] + 60, Math.min(g[0] + g[2] - 60, targetX));
      const d = Math.abs(clamped - targetX);
      if (d < bestDist) {
        bestDist = d;
        bestX = clamped;
      }
    }
    return bestX;
  }

  private refreshWorldRelics(): void {
    const lang = this.Q.lang ?? getLanguage();
    this.relics = SIDE_QUESTS.filter(
      (q) =>
        q.levelIndex === this.LV &&
        q.objectiveType === 'relic' &&
        typeof q.relicX === 'number' &&
        (this.META.questStatus[q.id] === 'active' || this.META.questStatus[q.id] === 'completed')
    ).map((q) => ({
      questId: q.id,
      title: getLocalizedSideQuest(q, lang).relicTitle,
      x: this.snapToGroundX(q.relicX!),
      completed: this.META.questStatus[q.id] === 'completed',
    }));
  }

  private completeSideQuest(qDef: SideQuestDef, fxX?: number, quietOnDialogue = false): void {
    const lang = this.Q.lang ?? getLanguage();
    const lQ = getLocalizedSideQuest(qDef, lang);
    if (this.META.questStatus[qDef.id] === 'completed') return;
    this.META.questStatus[qDef.id] = 'completed';
    this.META.questProgress[qDef.id] = qDef.targetCount;
    this.META.trust[qDef.giverId] = Math.min(100, (this.META.trust[qDef.giverId] ?? 0) + 20);
    this.META.alignment.honor += 1;
    this.META.alignment.wisdom += 1;

    if (qDef.blessingId && !this.META.activeBlessings.includes(qDef.blessingId)) {
      this.META.activeBlessings.push(qDef.blessingId);
    }

    const shardsReward = qDef.rewardShards ?? 1;
    this.META.shards += shardsReward;

    const maxHpNow = this.getMaxHp();
    if (qDef.id === 'quest-farnbagh') {
      this.P.en = Math.min(100, this.P.en + 40);
      this.farr = Math.min(100, this.farr + 30);
      for (const e of this.E) if (e.big && e.bt === 0 && !e.dead) e.hp = Math.max(46, Math.round(e.hp * 0.82));
    } else if (qDef.id === 'quest-persepolis-guards') {
      this.P.en = Math.min(100, this.P.en + 30);
      this.farr = Math.min(100, this.farr + 25);
    } else if (qDef.id === 'quest-derafsh') {
      this.P.hp = Math.min(maxHpNow, this.P.hp + 2);
      this.farr = Math.min(100, this.farr + 40);
    } else if (qDef.id === 'quest-hyrcanian-wolves') {
      this.P.en = Math.min(100, this.P.en + 35);
    } else if (qDef.id === 'quest-lut-mirage') {
      this.farr = Math.min(100, this.farr + 35);
      this.P.en = Math.min(100, this.P.en + 35);
    } else if (qDef.id === 'quest-simorgh-mirror') {
      this.farr = 100;
      this.P.en = Math.min(100, this.P.en + 40);
      this.P.hp = Math.min(maxHpNow, this.P.hp + 1);
    } else if (qDef.id === 'quest-alborz-icegates') {
      this.P.en = Math.min(100, this.P.en + 40);
      this.farr = Math.min(100, this.farr + 35);
    } else if (qDef.id === 'quest-kaveh-chain') {
      this.farr = 100;
      this.P.en = Math.min(100, this.P.en + 45);
      for (const e of this.E) if (e.big && e.bt === 1 && !e.dead) e.hp = Math.max(70, Math.round(e.hp * 0.78));
    } else if (qDef.id === 'quest-pasargadae-oath') {
      this.P.hp = Math.min(maxHpNow, this.P.hp + 2);
      this.farr = 100;
    }

    const bx = fxX ?? this.P.x + 12;
    const by = getGroundYAt(this.S, bx);
    this.joyTimer = 160;
    this.shk = Math.max(this.shk, 8);
    soundEngine.sfx('pickup');
    this.spawnStoryBeam(
      bx,
      '#ffe27a',
      95,
      56,
      lang === 'en'
        ? `✦ ${lQ.title} Completed (+${shardsReward} Shards)`
        : `✦ ${lQ.title} تکمیل شد (+${shardsReward} قطعه)`
    );
    this.spawnShockwave(bx, by - 40, 210, '#ffe27a', 42, 5);
    this.sp(bx, by - 48, 42, '#ffe9a8', 9, 44, -0.02, 1);
    this.bnT = 200;
    this.bnS = lQ.blessingName
      ? lang === 'en'
        ? `Quest Completed: ${lQ.title} · Blessing "${lQ.blessingName}"`
        : `تکمیل مأموریت: ${lQ.title} · برکت «${lQ.blessingName}»`
      : lang === 'en'
        ? `Quest Completed: ${lQ.title}`
        : `تکمیل مأموریت: ${lQ.title}`;

    this.award(
      `quest-${qDef.id}`,
      lang === 'en' ? `Side Quest: ${lQ.title}` : `مأموریت فرعی: ${lQ.title}`
    );
    if (!quietOnDialogue) {
      soundEngine.say(
        lang === 'en'
          ? `${lQ.title} is complete! ${lQ.blessingName ? `The blessing "${lQ.blessingName}" stays with you forever.` : lQ.mainStoryImpact}`
          : `${lQ.title} به انجام رسید! ${lQ.blessingName ? `برکت «${lQ.blessingName}» برای همیشه همراه تو شد.` : lQ.mainStoryImpact}`,
        CHARACTERS[qDef.giverId]?.speaker || 'narrator',
        true
      );
    }

    if (qDef.rewardXp) {
      this.grantXp(qDef.rewardXp, bx, by - 76);
    } else {
      this.saveMeta();
      this.emitHud();
    }
    this.refreshWorldRelics();
  }

  private advanceQuestProgress(objectiveType: 'slay' | 'walls', amount = 1): void {
    const lang = this.Q.lang ?? getLanguage();
    let changed = false;
    for (const q of SIDE_QUESTS) {
      if (q.levelIndex !== this.LV || q.objectiveType !== objectiveType) continue;
      if (this.META.questStatus[q.id] !== 'active') continue;
      const next = Math.min(q.targetCount, (this.META.questProgress[q.id] ?? 0) + amount);
      if (next !== (this.META.questProgress[q.id] ?? 0)) {
        this.META.questProgress[q.id] = next;
        changed = true;
        if (next >= q.targetCount) {
          this.completeSideQuest(q);
          return;
        } else {
          const lQ = getLocalizedSideQuest(q, lang);
          this.Fx.push({
            x: this.P.x + 12,
            y: this.P.y - 98,
            s: `${lQ.title}: ${next}/${q.targetCount}`,
            l: 52,
            col: '#ffe27a',
          });
        }
      }
    }
    if (changed) {
      this.saveMeta();
      this.emitHud();
    }
  }

  private spawnShockwave(x: number, y: number, maxR: number, col: string, duration = 30, lineW = 4): void {
    if (this.shockwaves.length >= 16) this.shockwaves.shift();
    this.shockwaves.push({ x, y, r: 8, maxR, col, l: duration, m: duration, lineW });
    this.weather.applyImpulse(x, y, this.cam, Math.min(260, maxR * 1.15), 3.4);
  }

  private spawnStoryBeam(x: number, col: string, duration = 70, w = 44, label?: string): void {
    if (this.storyBeams.length >= 12) this.storyBeams.shift();
    this.storyBeams.push({ x, col, l: duration, m: duration, w, label });
  }

  private createTrialEventForLevel(lv: number): TrialEventState {
    const lang = this.Q.lang ?? getLanguage();
    const configs: Array<{
      kind: TrialEventKind;
      title: string;
      hint: string;
    }> = [
      {
        kind: 'persepolis_collapse',
        title: 'لرزش تالار صد ستون',
        hint: 'ریزش آوار! از زیر نقطه‌های خطر بگذر یا دشمنان را زیر سنگ‌ها بکشان (سپر آوار را خرد می‌کند)',
      },
      {
        kind: 'hyrcanian_mist_vines',
        title: 'مه هیرکانی و ریشه‌های کمین‌گر',
        hint: 'مه سنگین و ریشه‌های خاردار! روی سکوها بپر یا گرگ‌ها را به دام ریشه‌ها بینداز',
      },
      {
        kind: 'lut_sandstorm',
        title: 'طوفان شن کویر لوت',
        hint: 'باد شدید! تیرها و حرکت هم‌جهت باد شتاب می‌گیرند و دَش از طوفان عبور می‌کند',
      },
      {
        kind: 'alborz_blizzard',
        title: 'کولاک و یخبندان البرز',
        hint: 'زمین یخ‌زده و لغزنده است؛ با ضربه دشمنان را روی یخ به لبهٔ پرتگاه سر بده و از قندیل بپرهیز',
      },
      {
        kind: 'damavand_eruption',
        title: 'فوران آتشفشان دماوند',
        hint: 'گدازه‌های زمین فوران می‌کنند! روی سکوها پناه بگیر؛ گرمای آتشفشان نیروی ایزدی را می‌افزاید',
      },
      {
        kind: 'pasargadae_farr',
        title: 'ستون‌های فرّ کیانی',
        hint: 'نور کیانی تابید! درون پرتوها فرّ و نیرویت بازیابی می‌شود و دشمنان سایه می‌سوزند',
      },
      {
        kind: 'ecbatana_eclipse',
        title: 'کسوف هفت‌رنگ هگمتانه',
        hint: 'جاذبه سبک شد! پرش‌های بلند بزن و از انفجار گوی‌های معلق خلأ دوری کن',
      },
    ];
    const c = configs[lv] || configs[0];
    const localized = getLocalizedTrialEvent(c.kind, c.title, c.hint, lang);
    return {
      kind: c.kind,
      phase: 'idle',
      timer: 360,
      duration: 680,
      windDir: 1,
      title: localized.title,
      hint: localized.hint,
      zones: [],
    };
  }

  private stepTrialEvent(): void {
    const ev = this.trialEvent;
    if (this.P.x < 220) return;

    if (ev.phase === 'idle') {
      ev.timer--;
      if (ev.timer <= 0) {
        ev.phase = 'warn';
        ev.duration = 110;
        ev.timer = ev.duration;
        ev.zones = [];

        const spawnGroundX = (offset: number) =>
          this.snapToGroundX(Math.max(240, Math.min(this.LEN - 260, this.P.x + 12 + offset)));

        if (ev.kind === 'persepolis_collapse') {
          soundEngine.sfx('danger');
          const nearEnemy = this.E.find((e) => !e.dead && Math.abs(e.x - this.P.x) < 420);
          const xs = [
            spawnGroundX(this.P.f * 45),
            spawnGroundX(-140),
            spawnGroundX(220),
            nearEnemy ? this.snapToGroundX(nearEnemy.x + 14) : spawnGroundX(340),
          ];
          ev.zones = xs.map((x, idx) => ({
            x,
            y: getGroundYAt(this.S, x),
            r: 36,
            kind: 'rubble',
            t: -idx * 10,
            warn: 85,
            dur: 50,
            curY: -70 - idx * 35,
            vy: 0,
            hitEnemies: new Set(),
          }));
        } else if (ev.kind === 'hyrcanian_mist_vines') {
          soundEngine.sfx('stele');
          const enemySpots = this.E.filter((e) => !e.dead && Math.abs(e.x - this.P.x) < 450).slice(0, 2);
          const xs = [
            spawnGroundX(this.P.f * 30),
            spawnGroundX(-160),
            spawnGroundX(210),
            ...enemySpots.map((e) => this.snapToGroundX(e.x + 14)),
          ];
          ev.zones = xs.map((x) => ({
            x,
            y: getGroundYAt(this.S, x),
            r: 34,
            kind: 'vine',
            t: 0,
            warn: 95,
            dur: 280,
            lastEnemyPulse: -99,
          }));
          ev.duration = 95;
          ev.timer = 95;
        } else if (ev.kind === 'lut_sandstorm') {
          const lang = this.Q.lang ?? getLanguage();
          ev.windDir = ev.windDir === 1 ? -1 : 1;
          soundEngine.sfx('dash');
          ev.hint =
            lang === 'en'
              ? ev.windDir === 1
                ? 'Sandstorm sweeping West to East! Arrows and rightward lunges accelerate; dash against the gale'
                : 'Sandstorm sweeping East to West! Arrows and leftward lunges accelerate; dash against the gale'
              : ev.windDir === 1
                ? 'طوفان شن از غرب به شرق! تیرها و یورش به راست شتاب می‌گیرند؛ در برابر باد دَش بزن'
                : 'طوفان شن از شرق به غرب! تیرها و یورش به چپ شتاب می‌گیرند؛ در برابر باد دَش بزن';
        } else if (ev.kind === 'alborz_blizzard') {
          ev.windDir = ev.windDir === 1 ? -1 : 1;
          soundEngine.sfx('danger');
          const xs = [spawnGroundX(0), spawnGroundX(-170), spawnGroundX(190), spawnGroundX(310)];
          ev.zones = xs.map((x, idx) => ({
            x,
            y: getGroundYAt(this.S, x),
            r: 30,
            kind: 'icicle',
            t: -idx * 22,
            warn: 95,
            dur: 45,
            curY: -60,
            vy: 0,
            hitEnemies: new Set(),
          }));
        } else if (ev.kind === 'damavand_eruption') {
          soundEngine.sfx('danger');
          const enemySpot = this.E.find((e) => !e.dead && Math.abs(e.x - this.P.x) < 420);
          const xs = [
            spawnGroundX(25),
            spawnGroundX(-155),
            spawnGroundX(205),
            enemySpot ? this.snapToGroundX(enemySpot.x + 14) : spawnGroundX(335),
          ];
          ev.zones = xs.map((x, idx) => ({
            x,
            y: getGroundYAt(this.S, x),
            r: 35,
            kind: 'magma',
            t: -idx * 14,
            warn: 105,
            dur: 120,
            hitEnemies: new Set(),
          }));
        } else if (ev.kind === 'pasargadae_farr') {
          soundEngine.sfx('bell');
          const xs = [spawnGroundX(-90), spawnGroundX(110), spawnGroundX(310)];
          ev.zones = xs.map((x) => ({
            x,
            y: getGroundYAt(this.S, x),
            r: 48,
            kind: 'farr_beam',
            t: 0,
            warn: 85,
            dur: 320,
            lastEnemyPulse: -99,
          }));
          ev.duration = 85;
          ev.timer = 85;
        } else if (ev.kind === 'ecbatana_eclipse') {
          soundEngine.sfx('danger');
          const xs = [spawnGroundX(-110), spawnGroundX(75), spawnGroundX(260)];
          ev.zones = xs.map((x, idx) => ({
            x,
            y: getGroundYAt(this.S, x) - 125 - (idx % 2) * 55,
            r: 46,
            kind: 'void_burst',
            t: -idx * 24,
            warn: 95,
            dur: 34,
            hitEnemies: new Set(),
          }));
        }
        if (ev.zones.length > 1) {
          const spaced: TrialZone[] = [];
          for (const z of ev.zones) {
            if (!spaced.some((prev) => Math.abs(prev.x - z.x) < 56)) {
              spaced.push(z);
            }
          }
          ev.zones = spaced;
        }
      }
      return;
    }

    if (ev.phase === 'warn') {
      ev.timer--;
      if (ev.kind === 'persepolis_collapse' || ev.kind === 'damavand_eruption') {
        this.shk = Math.max(this.shk, 1.3);
        if (this.tick % 6 === 0) {
          for (const z of ev.zones) {
            this.sp(
              z.x + (Math.random() - 0.5) * 40,
              ev.kind === 'persepolis_collapse' ? 12 + Math.random() * 40 : z.y - 4,
              1,
              ev.kind === 'persepolis_collapse' ? '#d8ba8a' : '#ff7c32',
              2,
              22,
              ev.kind === 'persepolis_collapse' ? 0.14 : -0.06,
              ev.kind === 'damavand_eruption' ? 1 : 0
            );
          }
        }
      }
      if (ev.timer <= 0) {
        ev.phase = 'active';
        ev.duration =
          ev.kind === 'persepolis_collapse'
            ? 145
            : ev.kind === 'damavand_eruption'
              ? 210
              : 330;
        ev.timer = ev.duration;
      }
      return;
    }

    // Active Phase
    ev.timer--;
    if (ev.kind === 'damavand_eruption') {
      this.P.en = Math.min(100, this.P.en + 0.08);
    }

    for (const z of ev.zones) {
      z.t++;
      const gy = z.y;
      if (z.kind === 'rubble' || z.kind === 'icicle') {
        if (z.t > 0 && (z.curY ?? -60) < gy) {
          z.vy = (z.vy ?? 0) + (z.kind === 'icicle' ? 1.05 : 0.92);
          z.curY = (z.curY ?? -60) + z.vy;
          const cy = z.curY;
          if (!z.hitPlayer && Math.abs(this.P.x + 12 - z.x) < z.r * 0.72 && Math.abs(this.P.y - 26 - cy) < 36) {
            if (this.P.par > 0) {
              z.hitPlayer = true;
              z.curY = gy + 99;
              this.recordParry();
              soundEngine.sfx('parry');
              this.P.en = Math.min(100, this.P.en + 16);
              this.shk = Math.max(this.shk, 5);
              this.sp(z.x, cy, 16, z.kind === 'icicle' ? '#bff2ff' : '#ffe27a', 7, 22, 0.1, 1);
              const lang = this.Q.lang ?? getLanguage();
              this.Fx.push({
                x: z.x,
                y: cy - 28,
                s: lang === 'en' ? 'Shattered!' : 'خرد شد!',
                l: 42,
                col: '#ffe27a',
              });
              continue;
            } else if (this.P.dash <= 0) {
              z.hitPlayer = true;
              this.hurt((Math.sign(this.P.x + 12 - z.x) || 1) * 7);
            }
          }
          if (cy >= gy) {
            z.curY = gy + 99;
            soundEngine.sfx('boom');
            this.shk = Math.max(this.shk, 6.5);
            this.sp(
              z.x,
              gy - 6,
              18,
              z.kind === 'icicle' ? '#c8f2ff' : '#d6b684',
              6.5,
              28,
              0.2,
              z.kind === 'icicle' ? 1 : 0
            );
            this.weather.applyImpulse(z.x, gy - 30, this.cam, 150, 3.2);
            this.damageReactiveProps(z.x, gy - 20, 58, 95, 2, z.kind === 'icicle' ? 'frost' : 'stone');
            if (!z.hitPlayer && this.P.dash <= 0 && Math.abs(this.P.x + 12 - z.x) < z.r && Math.abs(this.P.y - gy) < 48) {
              z.hitPlayer = true;
              this.hurt((Math.sign(this.P.x + 12 - z.x) || 1) * 7);
            }
            for (const e of this.E) {
              if (!e.dead && !z.hitEnemies?.has(e) && Math.abs(e.x + 14 - z.x) < z.r + 16 && Math.abs(e.y - gy) < 80) {
                z.hitEnemies?.add(e);
                this.hitE(e, 2, Math.sign(e.x + 14 - z.x) || 1, 8);
                const lang = this.Q.lang ?? getLanguage();
                this.Fx.push({
                  x: e.x + 14,
                  y: e.y - 84,
                  s: lang === 'en' ? 'Environmental hit!' : 'ضربه محیط!',
                  l: 38,
                  col: '#ffd27a',
                });
              }
            }
          }
        }
      } else if (z.kind === 'vine') {
        const erupting = z.t >= 0 && z.t % 64 < 38;
        if (erupting) {
          if (this.P.dash <= 0 && Math.abs(this.P.x + 12 - z.x) < z.r * 0.8 && this.P.y > gy - 52 && this.P.y <= gy + 24) {
            this.hurt((Math.sign(this.P.x + 12 - z.x) || 1) * 6);
          }
          if ((z.lastEnemyPulse ?? -99) + 42 <= z.t) {
            let hitAny = false;
            for (const e of this.E) {
              if (!e.dead && !e.big && Math.abs(e.x + 14 - z.x) < z.r + 10 && Math.abs(e.y - gy) < 55) {
                this.hitE(e, 1, -e.d, 4);
                hitAny = true;
              }
            }
            if (hitAny) z.lastEnemyPulse = z.t;
          }
        }
      } else if (z.kind === 'magma') {
        if (z.t === 1) {
          soundEngine.sfx('boom');
          this.shk = Math.max(this.shk, 5);
          this.sp(z.x, gy - 12, 16, '#ff8630', 6, 26, -0.06, 1);
          this.damageReactiveProps(z.x, gy - 30, 56, 110, 2, 'fire');
        }
        if (z.t >= 1 && z.t <= 88) {
          if (z.t % 5 === 0) this.sp(z.x + (Math.random() - 0.5) * 20, gy - Math.random() * 110, 2, '#ffb648', 2.5, 18, -0.06, 1);
          if (this.P.dash <= 0 && Math.abs(this.P.x + 12 - z.x) < z.r * 0.72 && this.P.y > gy - 120 && this.P.y <= gy + 24) {
            this.hurt((Math.sign(this.P.x + 12 - z.x) || 1) * 7);
          }
          for (const e of this.E) {
            if (!e.dead && !z.hitEnemies?.has(e) && Math.abs(e.x + 14 - z.x) < z.r + 12 && e.y > gy - 105) {
              z.hitEnemies?.add(e);
              this.hitE(e, 2, Math.sign(e.x + 14 - z.x) || 1, 7);
            }
          }
        }
      } else if (z.kind === 'farr_beam') {
        if (Math.abs(this.P.x + 12 - z.x) < z.r && this.P.y > gy - 180 && this.P.y <= gy + 24) {
          this.farr = Math.min(100, this.farr + 0.45);
          this.P.en = Math.min(100, this.P.en + 0.28);
          if (this.tick % 8 === 0) {
            this.sp(this.P.x + 12 + (Math.random() - 0.5) * 22, this.P.y - 26, 2, '#ffe89c', 2.2, 18, -0.04, 1);
          }
        }
        if ((z.lastEnemyPulse ?? -99) + 38 <= z.t) {
          let seared = false;
          for (const e of this.E) {
            if (!e.dead && Math.abs(e.x + 14 - z.x) < z.r + 8 && e.y > gy - 160) {
              this.hitE(e, 1, Math.sign(e.x + 14 - z.x) || 1, 3);
              seared = true;
            }
          }
          if (seared) z.lastEnemyPulse = z.t;
        }
      } else if (z.kind === 'void_burst') {
        if (z.t === 38) {
          soundEngine.sfx('surge');
          this.shk = Math.max(this.shk, 5);
          this.sp(z.x, z.y, 24, '#d088ff', 7, 26, 0, 1);
          this.weather.applyImpulse(z.x, z.y, this.cam, 150, 3.4);
          if (this.P.dash <= 0 && Math.hypot(this.P.x + 12 - z.x, this.P.y - 28 - z.y) < z.r + 14) {
            if (this.P.par > 0) {
              this.recordParry();
              this.P.en = Math.min(100, this.P.en + 20);
              const lang = this.Q.lang ?? getLanguage();
              this.Fx.push({
                x: z.x,
                y: z.y - 20,
                s: lang === 'en' ? 'Eclipse Parried!' : 'دفع کسوف!',
                l: 42,
                col: '#e8b4ff',
              });
            } else {
              this.hurt((Math.sign(this.P.x + 12 - z.x) || 1) * 7);
            }
          }
          for (const e of this.E) {
            if (!e.dead && !z.hitEnemies?.has(e) && Math.hypot(e.x + 14 - z.x, e.y - 36 - z.y) < z.r + 28) {
              z.hitEnemies?.add(e);
              this.hitE(e, 2, Math.sign(e.x + 14 - z.x) || 1, 7);
            }
          }
        }
      }
    }

    if (ev.timer <= 0) {
      ev.phase = 'idle';
      ev.timer = 640 + Math.round(Math.random() * 140);
      ev.zones = [];
    }
  }

  private handleInteract(): void {
    if (!this.nearbyInteraction) return;
    const lang = this.Q.lang ?? getLanguage();
    if (this.nearbyInteraction.kind === 'npc') {
      const npc = this.npcs.find((n) => `npc:${n.id}` === this.nearbyInteraction?.id);
      if (!npc) return;
      const baseNode = buildLocalizedReactiveDialogueNode(
        npc.encounterId,
        this.META.storyFlags ?? [],
        this.META.trust,
        lang
      );
      if (!baseNode) return;
      this.keys = {};
      npc.talked = true;

      const alreadyCompleted = this.META.completedDialogues.includes(npc.encounterId);
      const qDef = npc.questId ? SIDE_QUESTS.find((q) => q.id === npc.questId) : undefined;
      const lQDef = qDef ? getLocalizedSideQuest(qDef, lang) : undefined;
      const qStatus = npc.questId ? this.META.questStatus[npc.questId] : undefined;

      let node = baseNode;
      if (alreadyCompleted) {
        let followText =
          lang === 'en'
            ? 'Our pact is sealed, Haman. Ride onward through this trial with all your strength, for Persia’s fate rests in your hands.'
            : 'پیمان ما بسته شده است، هامان. با تمام توان در این خوان پیش بتاز که سرنوشت پارس در دستان توست.';
        let mood = npc.mood;
        if (lQDef && qStatus === 'active') {
          followText =
            lang === 'en'
              ? `"${lQDef.title}" still awaits you in this realm; seek out the "${lQDef.relicTitle}" and awaken it with Interact.`
              : `${lQDef.title} هنوز در همین منطقه چشم‌انتظار توست؛ نشانِ «${lQDef.relicTitle}» را بیاب و با کلید تعامل بیدار کن.`;
          mood = 'determined';
        } else if (lQDef && qStatus === 'completed') {
          followText =
            lang === 'en'
              ? `Well done, hero! You completed "${lQDef.title}" with honor. The strength of our bond rides with you to the heart of Ecbatana.`
              : `آفرین پهلوان! «${lQDef.title}» را با شکوه به پایان رساندی. نیروی پیوند ما تا قلب هگمتانه همراه تو خواهد بود.`;
          mood = 'joyful';
        }
        node = {
          id: `${npc.encounterId}-revisit`,
          characterId: baseNode.characterId,
          speaker: baseNode.speaker,
          mood,
          text: followText,
          choices: [
            {
              id: `${npc.encounterId}-revisit-leave`,
              label: lang === 'en' ? 'Bid farewell and return to battle' : 'خداحافظی و بازگشت به نبرد',
              consequenceHint:
                lang === 'en'
                  ? 'Continue onward without changing your current standing'
                  : 'ادامه مسیر بدون تغییر در وضعیت کنونی',
              outcomeMessage:
                lang === 'en' ? 'You pressed onward with resolve.' : 'مسیر خود را با استواری ادامه دادی.',
              effects: {},
            },
          ],
        };
      }

      this.dialogueState = 'OPENING';
      this.activeDialogue = { sequenceId: this.nextDialogueSeqId++, encounterId: npc.encounterId, node };
      this.emitHud();
    } else if (this.nearbyInteraction.kind === 'relic') {
      const rel = this.relics.find((r) => `relic:${r.questId}` === this.nearbyInteraction?.id);
      const qDef = rel ? SIDE_QUESTS.find((q) => q.id === rel.questId) : undefined;
      if (!rel || !qDef || rel.completed) return;

      rel.completed = true;
      this.completeSideQuest(qDef, rel.x);
    } else if (this.nearbyInteraction.kind === 'puzzle') {
      this.enterPuzzleMode();
    }
  }

  private nextLevel(): void {
    if (!this.tookDamageThisLevel) {
      this.award('flawless-stage');
    }
    this.markLevelCompleted(this.LV);
    this.META.maxLV = Math.max(this.META.maxLV, Math.min(this.LV + 1, LEVELS.length - 1));
    const orbsEarned = 3;
    const xpEarned = 80 + this.LV * 35;
    const scoreEarned = 500 + this.LV * 250;
    this.META.lightOrbs = (this.META.lightOrbs ?? 0) + orbsEarned;
    this.addScore(scoreEarned);
    this.grantXp(xpEarned);
    this.saveMeta();
    this.pendingStageClear = {
      completedLevel: this.LV,
      nextLevel: this.LV + 1,
      orbsEarned,
      xpEarned,
      scoreEarned,
    };
    this.keys = {};
    this.bowAiming = false;
    this.bowPendingRelease = false;
    soundEngine.sfx('orb');
    this.setPaused(true);
    this.emitHud();
  }

  private enterNextLevel(): void {
    const hp = this.P.hp;
    const sb = this.getSkillBonuses();
    this.secondWindUsed = false;
    this.P.x = 60;
    this.P.vx = 0;
    this.P.vy = 0;
    this.hist = [];
    this.tr = [];
    this.Pt = [];
    this.gh = [];
    this.farr = 100;
    this.cam = 0;
    this.loadLevel(this.LV + 1, false);
    this.P.y = getGroundYAt(this.S, this.P.x + this.P.w * 0.5);
    this.snapCameraToPlayer();
    this.P.hp = Math.min(this.getMaxHp(), hp + 2);
    if (sb.startEnergyBonus > 0) {
      this.P.en = Math.min(100, Math.max(this.P.en, sb.startEnergyBonus));
    }
    this.emitHud();
  }

  private saveAt(x: number, includeFullRun = false): void {
    if (this.gameMode === 'timeattack') {
      this.timeAttackCheckpointX = Math.max(this.timeAttackCheckpointX, x);
      return;
    }
    if (this.gameMode === 'arena') return;
    const snap: PersistedRunSnapshot = {
      lv: this.LV,
      x,
      y: includeFullRun ? this.P?.y : undefined,
      hp: includeFullRun ? this.P?.hp : undefined,
      ab: { ...this.P.ab },
      ar: this.P.ar,
      en: this.P.en,
      wp: this.P.wp,
      used: 0,
      ch: this.CH.map((c) => c.o),
      wf: this.WF.map((w) => w.u),
      dr: this.DR.map((d) => d.o),
      md: this.E.map((e) => (e.must && e.dead ? 1 : 0)),
      sv: this.SV.map((s) => s.on),
      bw: this.breakableWalls.filter((w) => w.broken).map((w) => w.id),
      cc: this.collapsibleColumns.filter((c) => c.collapsed).map((c) => c.id),
      qv: this.quivers.map((q) => (q.collected ? 1 : 0)),
      savedAt: Date.now(),
    };
    this.SVD = snap;
    try {
      localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(snap));
    } catch {
      // ignore
    }
  }

  private respawnFromSave(manualLoad = false): void {
    if (!this.SVD) return;
    const s = this.SVD;
    this.P.ab = { ...s.ab };
    this.loadLevel(s.lv, true);
    this.CH.forEach((c, i) => (c.o = s.ch[i] || 0));
    this.WF.forEach((w, i) => (w.u = s.wf[i] || 0));
    if (s.qv?.length) {
      this.quivers.forEach((q, i) => {
        q.collected = Boolean(s.qv?.[i]);
      });
    }
    this.DR.forEach((d, i) => {
      if (s.dr[i]) {
        d.o = 1;
        const k = this.S.indexOf(d.s);
        if (k >= 0) this.S.splice(k, 1);
      }
    });
    if (s.bw?.length) {
      const bwSet = new Set(s.bw);
      for (const bw of this.breakableWalls) {
        if (bwSet.has(bw.id)) {
          bw.broken = true;
          bw.stage = 3;
          bw.hp = 0;
          if (bw.collider) {
            const idx = this.S.indexOf(bw.collider);
            if (idx >= 0) this.S.splice(idx, 1);
          }
        }
      }
    }
    if (s.cc?.length) {
      const colSet = new Set(s.cc);
      for (const col of this.collapsibleColumns) {
        if (colSet.has(col.id)) {
          col.collapsed = true;
          col.collapseProgress = 1;
          col.hp = 0;
          if (!col.bridgeSolid) {
            const baseY = col.y + col.h;
            const pivotX = col.fallDir > 0 ? col.x + col.w : col.x;
            const bridgeX = col.fallDir > 0 ? pivotX : pivotX - col.h;
            const bridgeSolid = [bridgeX, baseY - 6, col.h, col.w];
            col.bridgeSolid = bridgeSolid;
            this.S.push(bridgeSolid);
          }
        }
      }
    }
    for (const cr of this.crumblingPlatforms) {
      cr.state = 'solid';
      cr.timer = 0;
    }
    this.E.forEach((e, i) => {
      e.leapY = 0;
      e.comboStep = 0;
      if (e.st > 3) e.st = 0;
      if (s.md[i]) {
        e.dead = 1;
        e.t = 99;
        this.alive--;
      }
    });
    for (const cg of this.combatGates) {
      const rem = this.E.filter(
        (e) =>
          !e.dead &&
          !e.big &&
          (e.guardianGateId === cg.id ||
            (e.x >= cg.arenaMinX - 45 && e.x <= cg.arenaMaxX + 45 && Math.abs(e.y - cg.y) < 120))
      ).length;
      cg.remainingEnemies = rem;
      if (rem === 0 || s.x > cg.x + 20) {
        cg.unlocked = true;
        cg.unlockAnim = 1;
      }
    }
    this.SV.forEach((a, i) => (a.on = s.sv[i] || 0));
    this.P.x = s.x;
    this.P.y = typeof s.y === 'number' ? s.y : getGroundYAt(this.S, s.x + this.P.w * 0.5);
    this.P.vx = 0;
    this.P.vy = 0;
    const maxHp = this.getMaxHp();
    this.P.hp = manualLoad && typeof s.hp === 'number' ? Math.max(1, Math.min(maxHp, s.hp)) : maxHp;
    const maxArrows = this.getMaxArrows();
    const minSavedArrows = Math.min(maxArrows, Math.max(3, Math.floor(maxArrows * 0.6)));
    this.P.ar = Math.min(maxArrows, Math.max(s.ar, minSavedArrows));
    this.P.en = Math.max(s.en, this.getSkillBonuses().startEnergyBonus);
    this.P.wp = s.wp;
    this.P.sg = 0;
    this.P.at = 0;
    this.P.crouch = false;
    this.P.crouchT = 0;
    this.P.h = 50;
    this.inv = 120;
    this.hist = [];
    this.tr = [];
    this.Pt = [];
    this.gh = [];
    this.snapCameraToPlayer();
    this.ban = 0;
    this.phase = 'play';
    this.bnT = 220;
    const lang = this.Q.lang ?? getLanguage();
    this.bnS =
      lang === 'en'
        ? manualLoad
          ? 'Saved game loaded'
          : 'Returned to last checkpoint'
        : manualLoad
          ? 'بازی ذخیره‌شده بارگذاری شد'
          : 'بازگشت به آخرین نقطه‌ی ذخیره';
    this.sayOnce(
      manualLoad ? 'respawn-manual' : 'respawn-hearth',
      lang === 'en'
        ? manualLoad
          ? 'Your adventure resumed from the last saved checkpoint.'
          : 'Farr-e Izadi carried you back to the last safe hearth.'
        : manualLoad
          ? 'ماجراجویی تو از آخرین نقطهٔ ذخیره از سر گرفته شد.'
          : 'فرّ ایزدی تو را به آخرین نقطه‌ی امن بازگرداند.',
      'narrator'
    );
    this.emitHud();
  }

  private endGame(s: 'over' | 'win'): void {
    const lang = this.Q.lang ?? getLanguage();
    if (s === 'over') {
      soundEngine.sfx('death');
      if (this.gameMode === 'arena') {
        this.arenaMaxCombo = Math.max(this.arenaMaxCombo, this.comboCount);
        soundEngine.say(
          lang === 'en'
            ? 'You fought heroically in the Battle Arena; now inscribe your name on the global leaderboard.'
            : 'در عرصه مبارزه قهرمانانه جنگیدی؛ اکنون نامت را در رتبه‌بندی جهانی ثبت کن.',
          'narrator',
          true
        );
        this.phase = 'over';
        this.lock = Date.now() + 700;
        this.emitHud();
        return;
      }
      if (this.gameMode === 'timeattack') {
        this.timeAttackDeaths++;
        const respX = Math.max(this.timeAttackCheckpointX, (this.cps[this.cp] ?? 0) + 40);
        this.P.x = respX;
        this.P.y = getGroundYAt(this.S, respX + this.P.w * 0.5);
        this.P.vx = 0;
        this.P.vy = 0;
        this.P.hp = this.getMaxHp();
        this.inv = 100;
        this.hist = [];
        this.snapCameraToPlayer();
        this.bnT = 130;
        this.bnS = lang === 'en' ? 'Quick Respawn (+1 Fault)' : 'بازگشت سریع (+۱ خطا)';
        soundEngine.sfx('bell');
        this.emitHud();
        return;
      }
      soundEngine.say(
        lang === 'en'
          ? 'Darkness prevailed in this battle; rise again after a short intermission.'
          : 'تاریکی بر این نبرد چیره شد؛ پس از تماشای آگهی کوتاه دوباره برخیز.',
        'narrator',
        true
      );
    } else if (s === 'win') {
      this.markLevelCompleted(this.LV);
      this.META.maxLV = LEVELS.length - 1;
      this.addScore(1500);
      this.grantXp(200);
      const endingId: EndingId = resolveEnding(
        this.META.trust,
        this.META.questStatus,
        this.META.alignment,
        this.META.storyFlags ?? []
      );
      this.META.achievedEnding = endingId;
      const ending = getLocalizedEnding(ENDINGS[endingId], lang);
      if (!this.tookDamageThisLevel) {
        this.award('flawless-stage');
      }
      this.award('campaign-finished', ending.title);
      this.spawnStoryBeam(this.P.x + 12, ending.color, 130, 72, ending.title);
      this.spawnShockwave(this.P.x + 12, this.P.y - 30, 320, ending.color, 55, 6);
      soundEngine.sfx('win');
      if (this.gameMode === 'campaign') {
        soundEngine.resetNarration();
        soundEngine.musicMode('ending');
      } else {
        soundEngine.say(ending.narration, 'narrator', true);
      }
    }
    this.phase = s;
    this.lock = Date.now() + 700;
    this.emitHud();
  }

  private finishTimeAttack(): void {
    const lang = this.Q.lang ?? getLanguage();
    const elapsedMs = Math.max(1000, Math.round((this.timeAttackTicks / 60) * 1000));
    const prevBest = this.META.timeAttackBestMs?.[this.timeAttackLevel];
    const isNewRecord = typeof prevBest !== 'number' || elapsedMs < prevBest;
    if (isNewRecord) {
      this.META.timeAttackBestMs = {
        ...(this.META.timeAttackBestMs ?? {}),
        [this.timeAttackLevel]: elapsedMs,
      };
      this.saveMeta();
    }
    this.timeAttackFinished = true;
    this.timeAttackIsNewRecord = isNewRecord;
    this.phase = 'win';
    this.lock = Date.now() + 700;
    this.spawnStoryBeam(
      this.P.x + 12,
      '#7fe8ff',
      110,
      62,
      lang === 'en' ? 'Time Attack Finished!' : 'پایان سرعت‌دو!'
    );
    this.spawnShockwave(this.P.x + 12, this.P.y - 30, 280, '#7fe8ff', 48, 5);
    soundEngine.sfx('win');
    soundEngine.say(
      lang === 'en'
        ? isNewRecord
          ? 'New personal Time Attack record set! Eternalize your time on the global leaderboard.'
          : 'Stage cleared with blazing speed! Submit your run to the Time Attack leaderboard.'
        : isNewRecord
          ? 'رکورد شخصی جدید در سرعت‌دو به ثبت رسید! زمانت را در جدول جهانی جاودانه کن.'
          : 'مرحله را با سرعت به پایان رساندی! نتیجه خودت را در جدول سرعت‌دو ثبت کن.',
      'narrator',
      true
    );
    this.emitHud();
  }

  private ensureStats() {
    if (!this.META.stats) {
      this.META.stats = {
        totalKills: 0,
        bestNoHitKills: 0,
        totalParries: 0,
        brokenWalls: 0,
        bestCombo: 0,
      };
    }
    return this.META.stats;
  }

  private award(id: string, fallbackTitle?: string): void {
    if (this.META.achievements.includes(id)) return;
    this.META.achievements.push(id);
    this.saveMeta();

    const lang = this.Q.lang ?? getLanguage();
    const rawDef = getAchievementDef(id);
    const def = rawDef ? getLocalizedAchievement(rawDef, lang) : undefined;
    const displayTitle = def?.title || fallbackTitle || id;

    this.Fx.push({
      x: this.P ? this.P.x + 12 : W / 2,
      y: this.P ? this.P.y - 120 : 240,
      s: `🏆 ${displayTitle}`,
      l: 120,
      col: '#ffe27a',
    });

    if (def) {
      soundEngine.sfx('stele');
      if (this.P) {
        this.spawnShockwave(this.P.x + 12, this.P.y - 36, 150, '#f6c453', 28, 4);
        this.sp(this.P.x + 12, this.P.y - 42, 22, '#ffe9a8', 7, 28, -0.02, 1);
      }
      const ev: AchievementUnlockEvent = {
        id: def.id,
        title: def.title,
        description: def.description,
        category: def.category,
        rarity: def.rarity,
        unlockedAt: Date.now(),
      };
      this.achievementListeners.forEach((fn) => fn(ev));
    }
  }

  private triggerComboMilestoneFeedback(comboCount: number): void {
    if (comboCount < 10 || comboCount % 10 !== 0 || !this.P) return;
    const px = this.P.x + 12;
    const py = this.P.y - 36;
    const isMajor = comboCount >= 20;
    const col = isMajor ? '#ff9d3b' : '#ffe27a';
    this.spawnShockwave(px, py, isMajor ? 220 : 155, col, 30, isMajor ? 5 : 4);
    this.sp(px, py, isMajor ? 26 : 16, col, isMajor ? 9 : 7, 26, -0.02, 1);
    this.triggerShake(isMajor ? 8.5 : 5.8, 0, -0.35);
    const lang = this.Q.lang ?? getLanguage();
    this.Fx.push({
      x: px,
      y: py - 58,
      s: lang === 'en' ? `✦ ${comboCount}× Combo Fury!` : `✦ خشم ${comboCount}× ضربه!`,
      l: 52,
      col,
    });
  }

  private recordParry(): void {
    const sb = this.getSkillBonuses();
    this.comboCount++;
    this.comboTimer = 210;
    this.triggerComboMilestoneFeedback(this.comboCount);
    if (this.P) {
      this.P.ad = 1;
      if (sb.parryFarrBonus > 0) {
        this.farr = Math.min(100, this.farr + sb.parryFarrBonus);
      }
      if (sb.parryCounterNova) {
        this.spawnShockwave(this.P.x + 12, this.P.y - 34, 130, '#ffb84d', 24, 4);
        this.sp(this.P.x + 12, this.P.y - 34, 18, '#ffae48', 7, 20, 0.05, 1);
        for (const en of this.E) {
          if (!en.dead && !en.big && Math.abs(en.x + 14 - (this.P.x + 12)) < 118 && Math.abs(en.y - this.P.y) < 76) {
            en.st = 4;
            en.t = 0;
            this.hitE(en, 2, Math.sign(en.x + 14 - (this.P.x + 12)) || this.P.f, 8, false);
          }
        }
        this.parryHealCounter++;
        if (this.parryHealCounter >= 3) {
          this.parryHealCounter = 0;
          const maxHp = this.getMaxHp();
          if (this.P.hp < maxHp) {
            this.P.hp = Math.min(maxHp, this.P.hp + 1);
            const lang = this.Q.lang ?? getLanguage();
            this.Fx.push({
              x: this.P.x + 12,
              y: this.P.y - 78,
              s: lang === 'en' ? '+1 HP (Fiery Riposte)' : '+۱ جان (ضدحمله آذرین)',
              l: 48,
              col: '#7fe8a8',
            });
          }
        }
      }
    }
    if (this.hasBlessing('blessing-cyrus-oath') && this.P) {
      this.P.en = Math.min(100, this.P.en + 10);
      this.farr = Math.min(100, this.farr + 12);
    }
    if (this.hasBlessing('blessing-farnbagh') && this.P) {
      this.P.en = Math.min(100, this.P.en + 4);
    }
    const stats = this.ensureStats();
    stats.totalParries++;
    this.addScore(25);
    if (this.comboCount > stats.bestCombo) {
      stats.bestCombo = this.comboCount;
    }
    this.saveMeta();
    if (stats.totalParries >= 5) {
      this.award('parry-master');
    }
    if (this.comboCount >= 7) {
      this.award('combo-master');
    }
    this.emitHud();
  }

  private okToExit(): boolean {
    return this.E.every((e) => !e.must || e.dead);
  }

  private ov(x: number, y: number, w: number, h: number, s: number[]): boolean {
    return x < s[0] + s[2] && x + w > s[0] && y < s[1] + s[3] && y + h > s[1];
  }

  private isHorizontalPlatform(s: number[]): boolean {
    // Moving lifts and horizontal floor/balcony/bridge slabs (h <= 40, wider than tall, playable elevation)
    return s.length > 4 || (s[3] <= 40 && s[2] >= 48 && s[1] > -180);
  }

  private shouldDropThroughPlatform(ry: number): boolean {
    return (this.dropThroughTicks > 0 && ry <= this.dropThroughMaxY + 6) || Boolean(this.keys.drop);
  }

  private canStandFromCrouch(): boolean {
    if (!this.P) return true;
    return !this.boxSolidOnly(this.P.x + 1, this.P.y - 50, this.P.w - 2, 23);
  }

  private boxSolidOnly(x: number, y: number, w: number, h: number): boolean {
    if (this.S.some((s) => !this.isHorizontalPlatform(s) && this.ov(x, y, w, h, s))) return true;
    if (this.collapsibleColumns.some((cc) => !cc.collapsed && this.ov(x, y, w, h, [cc.x, cc.y, cc.w, cc.h]))) return true;
    if (this.puzzleGate && !this.puzzleGate.solved && this.ov(x, y, w, h, [this.puzzleGate.x + 34, -360, 28, GY + 500])) {
      return true;
    }
    return false;
  }

  private isOverlappingSemiSolid(x: number, y: number, w: number, h: number): number | null {
    const top = y - h;
    for (const s of this.S) {
      if (!this.isHorizontalPlatform(s)) continue;
      if (this.ov(x, top, w, h, s)) return s[1];
    }
    for (const cr of this.crumblingPlatforms) {
      if (cr.state === 'fallen') continue;
      if (this.ov(x, top, w, h, [cr.x, cr.y, cr.w, cr.h])) return cr.y;
    }
    return null;
  }

  private getOneWaySupportYUnderFeet(): number | null {
    const px = this.P.x + 2;
    const pw = this.P.w - 4;
    const py = this.P.y;
    if (this.boxSolidOnly(px, py, pw, 2)) return null;

    let bestY: number | null = null;
    for (const s of this.S) {
      if (!this.isHorizontalPlatform(s)) continue;
      if (px + pw > s[0] && px < s[0] + s[2] && Math.abs(py - s[1]) <= 4) {
        if (bestY === null || s[1] < bestY) bestY = s[1];
      }
    }
    for (const cr of this.crumblingPlatforms) {
      if (cr.state === 'fallen') continue;
      if (px + pw > cr.x && px < cr.x + cr.w && Math.abs(py - cr.y) <= 4) {
        if (bestY === null || cr.y < bestY) bestY = cr.y;
      }
    }
    return bestY;
  }

  private hasPlayerGroundSupport(): boolean {
    const px = this.P.x + 2;
    const pw = this.P.w - 4;
    const py = this.P.y;
    if (this.boxSolidOnly(px, py, pw, 2)) return true;
    if (this.P.vy < 0) return false;

    for (const s of this.S) {
      if (!this.isHorizontalPlatform(s)) continue;
      if (this.shouldDropThroughPlatform(s[1])) continue;
      if (px + pw > s[0] && px < s[0] + s[2] && Math.abs(py - s[1]) <= 3) return true;
    }
    for (const cr of this.crumblingPlatforms) {
      if (cr.state === 'fallen') continue;
      if (this.shouldDropThroughPlatform(cr.y)) continue;
      if (px + pw > cr.x && px < cr.x + cr.w && Math.abs(py - cr.y) <= 3) return true;
    }
    return false;
  }

  private box(x: number, y: number, w: number, h: number): boolean {
    if (this.S.some((s) => this.ov(x, y, w, h, s))) return true;
    if (this.crumblingPlatforms.some((cr) => cr.state !== 'fallen' && this.ov(x, y, w, h, [cr.x, cr.y, cr.w, cr.h]))) {
      return true;
    }
    if (this.collapsibleColumns.some((cc) => !cc.collapsed && this.ov(x, y, w, h, [cc.x, cc.y, cc.w, cc.h]))) return true;
    if (this.combatGates.some((cg) => !cg.unlocked && this.ov(x, y, w, h, [cg.x - 16, -420, 32, GY + 560]))) {
      return true;
    }
    if (this.puzzleGate && !this.puzzleGate.solved && this.ov(x, y, w, h, [this.puzzleGate.x + 34, -360, 28, GY + 500])) {
      return true;
    }
    return false;
  }

  private pushParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    maxLife: number,
    c: string,
    g: number,
    a: number,
    sz?: number
  ): void {
    const cap = this.getMaxParticleBudget();
    if (this.Pt.length >= cap) {
      // Recycle slot 0 via swap when full so high-combo/boss bursts remain responsive without unbounded growth
      const recycled = this.Pt[0];
      recycled.x = x;
      recycled.y = y;
      recycled.vx = vx;
      recycled.vy = vy;
      recycled.l = life;
      recycled.m = maxLife;
      recycled.c = c;
      recycled.g = g;
      recycled.a = a;
      recycled.sz = sz;
      return;
    }
    const p = this.ptPool.pop();
    if (p) {
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.l = life;
      p.m = maxLife;
      p.c = c;
      p.g = g;
      p.a = a;
      p.sz = sz;
      this.Pt.push(p);
    } else {
      this.Pt.push({ x, y, vx, vy, l: life, m: maxLife, c, g, a, sz });
    }
  }

  private sp(
    x: number,
    y: number,
    n: number,
    col: string,
    sd: number,
    l: number,
    g = 0,
    add = 0
  ): void {
    if (col === '#fff3c4' && n >= 12) soundEngine.sfx('parry');
    const pMult = Math.max(0.45, Math.min(1.4, +this.Q.parts || 1));
    const perfScale = this.isCoarseViewport ? Math.min(0.65, this.adaptivePerfScale) : this.adaptivePerfScale;
    const maxBurst = this.isCoarseViewport ? 20 : 44;
    const count = Math.max(1, Math.min(maxBurst, Math.round(n * pMult * perfScale)));
    const cap = this.getMaxParticleBudget();
    for (let i = 0; i < count && this.Pt.length < cap; i++) {
      const a = Math.random() * 6.28318;
      const s = Math.random() * sd;
      this.pushParticle(
        x,
        y,
        Math.cos(a) * s,
        Math.sin(a) * s - (g ? 1 : 0),
        l * (0.6 + Math.random() * 0.6),
        l,
        col,
        g,
        add
      );
    }
  }

  private triggerShake(power: number, dirX = 0, dirY = 0): void {
    const capped = Math.min(13.5, Math.max(0, power));
    if (capped <= 0.1) return;
    this.shk = Math.min(13.5, Math.max(this.shk, capped));
    const kick = Math.min(8, capped * 0.65);
    if (dirX !== 0) this.shkX = Math.max(-9, Math.min(9, this.shkX + dirX * kick));
    if (dirY !== 0) this.shkY = Math.max(-9, Math.min(9, this.shkY + dirY * kick));
  }

  private hurt(kx: number, dm = 1, shakePower = 10, hitSfx = 'hurt', ignoreDash = false): void {
    if ((this.inv > 0 && !(ignoreDash && this.P.dash > 0 && this.inv <= 2)) || (!ignoreDash && this.P.dash > 0)) return;
    if (ignoreDash && this.P.dash > 0) this.P.dash = 0;
    if (!this.isAdv() && dm > 1 && this.LV <= 2) {
      dm = Math.max(1, dm - 1);
    }
    this.P.hp -= dm;
    this.inv = this.isAdv() ? 92 : 112;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.combatTensionTimer = Math.max(this.combatTensionTimer, 180);
    this.streakNoHitKills = 0;
    this.tookDamageThisLevel = true;
    this.tookDamageInBossFight = true;
    this.arenaWaveTookDamage = true;

    // Second Wind (تنِ رویین‌تن جاویدان): survive lethal hit once per level/arena run!
    if (this.P.hp <= 0 && this.getSkillBonuses().secondWindRevive && !this.secondWindUsed) {
      this.secondWindUsed = true;
      this.P.hp = 1;
      this.inv = 140;
      this.P.en = Math.min(100, this.P.en + 35);
      this.farr = Math.min(100, this.farr + 40);
      soundEngine.sfx('surge');
      this.hs = 10;
      this.triggerShake(11, 0, 0);
      this.spawnShockwave(this.P.x + 12, this.P.y - 34, 220, '#c4ffe0', 38, 6);
      this.sp(this.P.x + 12, this.P.y - 34, 34, '#c4ffe0', 9, 32, -0.02, 1);
      const lang = this.Q.lang ?? getLanguage();
      this.Fx.push({
        x: this.P.x + 12,
        y: this.P.y - 84,
        s: lang === 'en' ? 'Invincible! Risen from Death!' : 'رویین‌تنی! رستاخیز از مرگ!',
        l: 75,
        col: '#c4ffe0',
      });
      for (const e of this.E) {
        if (!e.dead && !e.big && Math.abs(e.x + 14 - (this.P.x + 12)) < 165 && Math.abs(e.y - this.P.y) < 95) {
          e.st = 4;
          e.t = 0;
          e.kb = (Math.sign(e.x + 14 - (this.P.x + 12)) || 1) * 14;
        }
      }
      this.emitHud();
      return;
    }

    soundEngine.sfx(hitSfx);
    if (this.P.clingKind) {
      this.P.clingKind = null;
      this.P.clingIdx = -1;
      this.P.clingCd = 18;
    }
    this.P.vx = kx;
    this.P.vy = shakePower >= 20 ? -8 : -6;
    this.hs = Math.max(this.hs, shakePower >= 20 ? 11 : 6);
    const calibrated = shakePower >= 20 ? 11.5 : Math.min(9.5, Math.max(6, shakePower * 0.65));
    this.triggerShake(calibrated, Math.sign(kx) * 0.6, 0.4);
    this.sp(this.P.x + 12, this.P.y - 30, shakePower >= 20 ? 24 : 14, shakePower >= 20 ? '#ff9842' : '#ff4050', shakePower >= 20 ? 8 : 6, 26, 0.2, 1);
    if (this.P.hp <= 0) this.endGame('over');
    this.emitHud();
  }

  private isAABBEmbedded(x: number, y: number, w: number, h: number): boolean {
    const ix = x + 2;
    const iy = y - h + 2;
    const iw = Math.max(2, w - 4);
    const ih = Math.max(2, h - 4);
    return this.boxSolidOnly(ix, iy, iw, ih);
  }

  public toggleDebugHitboxes(): boolean {
    this.debugHitboxes = !this.debugHitboxes;
    return this.debugHitboxes;
  }

  public setDebugHitboxes(enabled: boolean): void {
    this.debugHitboxes = enabled;
  }

  public getDebugHitboxes(): boolean {
    return this.debugHitboxes;
  }

  private hasInternalWallIntrusion(x: number, y: number, w: number, h: number): boolean {
    const ix = x + 3;
    const iy = y - h + 3;
    const iw = Math.max(2, w - 6);
    const ih = Math.max(2, h - 6);
    for (const s of this.S) {
      // Check true internal vertical walls / pillars / solid blocks (exclude one-way horizontal floors)
      if (!this.isHorizontalPlatform(s) && (s[3] >= 56 || s[2] <= 80) && this.ov(ix, iy, iw, ih, s)) {
        return true;
      }
    }
    if (this.collapsibleColumns.some((cc) => !cc.collapsed && this.ov(ix, iy, iw, ih, [cc.x, cc.y, cc.w, cc.h]))) {
      return true;
    }
    if (this.combatGates.some((cg) => !cg.unlocked && this.ov(ix, iy, iw, ih, [cg.x - 16, -420, 32, GY + 560]))) {
      return true;
    }
    if (this.puzzleGate && !this.puzzleGate.solved && this.ov(ix, iy, iw, ih, [this.puzzleGate.x + 34, -360, 28, GY + 500])) {
      return true;
    }
    return false;
  }

  private getCoyoteForSupport(): number {
    const pxLeft = this.P.x + 2;
    const pxRight = this.P.x + this.P.w - 2;
    const py = this.P.y;
    for (const cr of this.crumblingPlatforms) {
      if (cr.state !== 'fallen' && pxRight > cr.x && pxLeft < cr.x + cr.w && Math.abs(py - cr.y) <= 3) {
        return 11;
      }
    }
    for (const s of this.S) {
      if (pxRight > s[0] && pxLeft < s[0] + s[2] && Math.abs(py - s[1]) <= 3) {
        if (s.length > 4 || s[2] <= 240) return 11;
      }
    }
    return 8;
  }

  private updateMovingPlatformsAndCarry(): void {
    for (const s of this.S) {
      if (s.length <= 4) continue;
      const ox = s[0];
      const oy = s[1];
      const q = Math.sin(this.tick * s[8] + s[9]);
      const nx = s[4] + q * s[6];
      const ny = s[5] + q * s[7];
      const dx = nx - ox;
      const dy = ny - oy;
      s[0] = nx;
      s[1] = ny;

      const droppingThis = this.shouldDropThroughPlatform(Math.min(oy, ny));
      const wasRiding =
        !droppingThis &&
        this.P.g &&
        this.P.x + this.P.w > ox + 1 &&
        this.P.x < ox + s[2] - 1 &&
        Math.abs(this.P.y - oy) <= 4;

      if (wasRiding) {
        if (!this.boxSolidOnly(this.P.x + dx, this.P.y - this.P.h, this.P.w, this.P.h - 2)) {
          this.P.x += dx;
        }
        if (!this.boxSolidOnly(this.P.x, this.P.y + dy - this.P.h, this.P.w, this.P.h - 2)) {
          this.P.y += dy;
        }
      } else if (
        !droppingThis &&
        this.P.vy >= 0 &&
        this.P.x + this.P.w > nx + 1 &&
        this.P.x < nx + s[2] - 1 &&
        this.P.y >= ny &&
        this.P.y - Math.max(oy, ny) <= 14
      ) {
        // Land cleanly on top if descending onto a moving one-way lift; pass freely from underneath
        this.P.y = ny;
        this.P.vy = 0;
      }
    }
  }

  private resolveHorizontalSolid(rx: number, ry: number, rw: number, rh: number, allowStepUp: boolean, stepLimit: number): void {
    if (!this.ov(this.P.x, this.P.y - this.P.h, this.P.w, this.P.h, [rx, ry, rw, rh])) return;
    const climb = this.P.y - ry;
    const effectiveLimit = this.P.g ? stepLimit : this.P.vy >= -1.5 ? 10 : 0;
    if (
      allowStepUp &&
      climb > 0 &&
      climb <= effectiveLimit &&
      !this.boxSolidOnly(this.P.x, ry - this.P.h, this.P.w, this.P.h - 2)
    ) {
      this.P.y = ry;
      if (this.P.vy > 0) this.P.vy = 0;
      return;
    }
    const penLeft = this.P.x + this.P.w - rx;
    const penRight = rx + rw - this.P.x;
    if (this.P.vx > 0.05) {
      this.P.x = rx - this.P.w;
    } else if (this.P.vx < -0.05) {
      this.P.x = rx + rw;
    } else {
      this.P.x = penLeft <= penRight ? rx - this.P.w : rx + rw;
    }
    this.P.vx = 0;
  }

  private mvx(): void {
    const stepLimit = 22;
    this.P.x += this.P.vx;
    if (this.gameMode === 'arena') {
      if (this.P.x < 10) {
        this.P.x = 10;
        this.P.vx = 0;
      } else if (this.P.x > this.LEN - this.P.w - 10) {
        this.P.x = this.LEN - this.P.w - 10;
        this.P.vx = 0;
      }
    } else if (this.P.x < 0) {
      this.P.x = 0;
      this.P.vx = 0;
    }
    for (const s of this.S) {
      // Horizontal one-way platforms never block lateral movement or snag jumps from below
      if (this.isHorizontalPlatform(s)) continue;
      this.resolveHorizontalSolid(s[0], s[1], s[2], s[3], true, stepLimit);
    }
    for (const cc of this.collapsibleColumns) {
      if (!cc.collapsed) {
        this.resolveHorizontalSolid(cc.x, cc.y, cc.w, cc.h, false, 0);
      }
    }
    if (
      this.puzzleGate &&
      !this.puzzleGate.solved &&
      this.ov(this.P.x, this.P.y - this.P.h, this.P.w, this.P.h, [this.puzzleGate.x + 34, -360, 28, GY + 500])
    ) {
      const gx = this.puzzleGate.x + 34;
      const penLeft = this.P.x + this.P.w - gx;
      const penRight = gx + 28 - this.P.x;
      this.P.x = this.P.vx > 0.05 ? gx - this.P.w : this.P.vx < -0.05 ? gx + 28 : penLeft <= penRight ? gx - this.P.w : gx + 28;
      this.P.vx = 0;
      if (this.tick % 50 === 0) {
        const isEn = (this.Q.lang ?? getLanguage()) === 'en';
        this.Fx.push({
          x: this.puzzleGate.x,
          y: this.P.y - 82,
          s: isEn ? 'Unlock the 3D Puzzle [E]' : 'معمای سه‌بعدی را بگشا [E]',
          l: 55,
          col: '#ffe27a',
        });
      }
    }
  }

  private resolveVerticalSolid(rx: number, ry: number, rw: number, rh: number): void {
    if (!this.ov(this.P.x, this.P.y - this.P.h, this.P.w, this.P.h, [rx, ry, rw, rh])) return;
    if (this.P.vy > 0) {
      this.P.y = ry;
      this.P.vy = 0;
    } else if (this.P.vy < 0) {
      // Corner nudge forgiveness when clipping underside edge of a narrow/floating ledge by <= 8px
      const overlapLeft = this.P.x + this.P.w - rx;
      const overlapRight = rx + rw - this.P.x;
      if (overlapLeft > 0 && overlapLeft <= 8 && !this.boxSolidOnly(rx - this.P.w - 1, this.P.y - this.P.h, this.P.w, this.P.h)) {
        this.P.x = rx - this.P.w - 1;
        return;
      }
      if (overlapRight > 0 && overlapRight <= 8 && !this.boxSolidOnly(rx + rw + 1, this.P.y - this.P.h, this.P.w, this.P.h)) {
        this.P.x = rx + rw + 1;
        return;
      }
      this.P.y = ry + rh + this.P.h;
      this.P.vy = 0;
    } else {
      const penTop = this.P.y - ry;
      const penBot = ry + rh - (this.P.y - this.P.h);
      if (penTop <= penBot) {
        this.P.y = ry;
      } else {
        this.P.y = ry + rh + this.P.h;
      }
    }
  }

  private resolveOneWayPlatformY(rx: number, ry: number, rw: number, prevY: number): void {
    if (this.shouldDropThroughPlatform(ry)) return;
    if (this.P.vy < 0) return;
    if (this.P.x + this.P.w <= rx || this.P.x >= rx + rw) return;
    if (prevY <= ry + 12 && this.P.y >= ry) {
      this.P.y = ry;
      this.P.vy = 0;
    }
  }

  private mvy(): void {
    const prevY = this.P.y;
    this.P.y += this.P.vy;
    for (const s of this.S) {
      if (this.isHorizontalPlatform(s)) {
        this.resolveOneWayPlatformY(s[0], s[1], s[2], prevY);
      } else {
        this.resolveVerticalSolid(s[0], s[1], s[2], s[3]);
      }
    }
    for (const cr of this.crumblingPlatforms) {
      if (cr.state !== 'fallen') {
        this.resolveOneWayPlatformY(cr.x, cr.y, cr.w, prevY);
      }
    }
    for (const cc of this.collapsibleColumns) {
      if (!cc.collapsed) {
        this.resolveVerticalSolid(cc.x, cc.y, cc.w, cc.h);
      }
    }
  }

  private snapToLastValidPosition(reason: string): void {
    const fromX = this.P.x;
    const fromY = this.P.y;
    const w = this.P.w;
    const h = this.P.h;

    const candidates: Array<{ x: number; y: number }> = [];
    if (this.prevValidPos.lv === this.LV) {
      candidates.push({ x: this.prevValidPos.x, y: this.prevValidPos.y });
      // Also probe small local offsets around previous valid frame position in case a moving platform swept past it
      for (const [ox, oy] of [[0, -8], [-12, 0], [12, 0], [0, -18], [-22, -6], [22, -6]]) {
        candidates.push({ x: this.prevValidPos.x + ox, y: this.prevValidPos.y + oy });
      }
    }
    if (this.lastSafePos.lv === this.LV) {
      candidates.push({ x: this.lastSafePos.x, y: this.lastSafePos.y });
    }
    const cpX = (this.cps[this.cp] ?? 20) + 40;
    const cpY = getGroundYAt(this.S, cpX + 12);
    candidates.push({ x: cpX, y: cpY });

    let snapX = cpX;
    let snapY = cpY;
    for (const c of candidates) {
      if (!this.isAABBEmbedded(c.x, c.y, w, h) && !this.hasInternalWallIntrusion(c.x, c.y, w, h)) {
        snapX = c.x;
        snapY = c.y;
        break;
      }
    }

    this.P.x = snapX;
    this.P.y = snapY;
    this.P.vx = 0;
    this.P.vy = 0;
    this.P.dash = 0;
    this.P.lock = 0;
    this.inv = Math.max(this.inv, 36);
    this.stuckFrames = 0;
    this.stuckCheckX = snapX;
    this.stuckCheckY = snapY;
    this.debugSnapCount++;
    this.debugLastSnapTick = this.tick;
    this.debugLastSnapFrom = { x: fromX, y: fromY };
    this.debugLastSnapTo = { x: snapX, y: snapY };
    this.debugLastSnapReason = reason;
    this.sp(this.P.x + 12, this.P.y - 24, 16, '#ffe27a', 5, 22, -0.02, 1);
    const isEn = (this.Q.lang ?? getLanguage()) === 'en';
    this.Fx.push({
      x: this.P.x + 12,
      y: this.P.y - 72,
      s: isEn ? 'Returned to Safe Spot' : 'بازنشانی به نقطهٔ ایمن',
      l: 42,
      col: '#ffe27a',
    });
  }

  private resolveEmbeddedAndStuck(): void {
    const embedded = this.isAABBEmbedded(this.P.x, this.P.y, this.P.w, this.P.h);
    const wallIntruded = this.hasInternalWallIntrusion(this.P.x, this.P.y, this.P.w, this.P.h);

    if (!embedded && !wallIntruded) {
      this.stuckFrames = 0;
      this.stuckCheckX = this.P.x;
      this.stuckCheckY = this.P.y;
      // Record continuous Last Valid Position (LVP) across airborne, dash, and grounded states
      this.prevValidPos = { x: this.P.x, y: this.P.y, lv: this.LV };
      const standingOnSpike = this.spikes.some(
        ([sx, sw]) => this.P.x + 22 > sx && this.P.x + 4 < sx + sw
      );
      if (this.P.g && !standingOnSpike && hasWalkableGroundAt(this.S, this.P.x + this.P.w * 0.5)) {
        const onCrumble = this.crumblingPlatforms.some(
          (cr) => this.P.x + this.P.w > cr.x && this.P.x < cr.x + cr.w && Math.abs(this.P.y - cr.y) <= 4
        );
        if (!onCrumble) {
          this.lastSafePos = { x: this.P.x, y: this.P.y, lv: this.LV };
        }
      }
      return;
    }

    // Immediate snap back to Last Valid Position (previous frame) if core penetrates an internal wall
    if (wallIntruded) {
      // Allow tiny <= 6px edge graze push-out only if it completely clears both embed and wall intrusion
      for (const [ox, oy] of [[0, -4], [-5, 0], [5, 0], [0, -8]] as Array<[number, number]>) {
        if (
          !this.isAABBEmbedded(this.P.x + ox, this.P.y + oy, this.P.w, this.P.h) &&
          !this.hasInternalWallIntrusion(this.P.x + ox, this.P.y + oy, this.P.w, this.P.h)
        ) {
          this.P.x += ox;
          this.P.y += oy;
          this.P.vx = 0;
          if (oy < 0 && this.P.vy > 0) this.P.vy = 0;
          this.stuckFrames = 0;
          return;
        }
      }
      this.snapToLastValidPosition('wall');
      return;
    }

    // Gentle MTV probes for minor thin-floor/platform edge overlaps
    const offsets: Array<[number, number]> = [
      [0, -4], [0, -8], [0, -14],
      [-6, 0], [6, 0], [-12, 0], [12, 0],
      [-6, -10], [6, -10], [0, 8],
    ];
    for (const [ox, oy] of offsets) {
      if (!this.isAABBEmbedded(this.P.x + ox, this.P.y + oy, this.P.w, this.P.h)) {
        this.P.x += ox;
        this.P.y += oy;
        this.P.vx = 0;
        if (oy < 0 && this.P.vy > 0) this.P.vy = 0;
        this.stuckFrames = 0;
        return;
      }
    }

    // Continuous stuck counter -> Snap back to Last Valid Position
    const motionless =
      Math.abs(this.P.x - this.stuckCheckX) < 0.25 &&
      Math.abs(this.P.y - this.stuckCheckY) < 0.25;
    this.stuckFrames += motionless ? 2 : 1;
    this.stuckCheckX = this.P.x;
    this.stuckCheckY = this.P.y;

    if (this.stuckFrames >= 2) {
      this.snapToLastValidPosition('stuck');
    }
  }

  private hitE(
    e: EnemyEntity,
    d: number,
    dir: number,
    kb: number,
    isMelee = false,
    isPlayerBow = false
  ): void {
    if (e.dead) return;
    const isHeavyBreak = Boolean(this.P.heavyStrike && this.P.heavyStrike > 0);
    const shieldBypassed = Boolean(e.shBypass && e.shBypass > 0);
    const hasTempShield = Boolean(e.shieldRaise && e.shieldRaise > 0);
    const shieldActive = Boolean(e.sh) || hasTempShield;
    if (
      shieldActive &&
      e.d === -dir &&
      e.st !== 4 &&
      !shieldBypassed &&
      !this.P.sg &&
      this.P.wp !== 1 &&
      !isHeavyBreak &&
      (!hasTempShield || this.P.combo < 3)
    ) {
      soundEngine.sfx('clang');
      const lang = this.Q.lang ?? getLanguage();
      this.Fx.push({
        x: e.x + 14,
        y: e.y - 90,
        s: hasTempShield
          ? lang === 'en'
            ? 'Guard! (3rd hit or Heavy)'
            : 'گارد دشمن! (ضربه سوم یا سنگین)'
          : lang === 'en'
            ? 'Shield! (Dash or Heavy)'
            : 'سپر! (دَش یا ضربه سنگین)',
        l: 36,
        col: '#9fe2ff',
      });
      this.sp(e.x + 14 - dir * 14, e.y - 40, 8, '#cfd5e6', 6, 14, 0, 1);
      e.fl = 3;
      this.hs = 2;
      return;
    }
    if (
      shieldActive &&
      (isHeavyBreak ||
        this.P.wp === 1 ||
        this.P.combo === 3 ||
        this.P.sg > 0 ||
        (isMelee && this.P.wp === 1 && this.getSkillBonuses().maceArmorCrush)) &&
      !shieldBypassed &&
      e.st !== 4
    ) {
      e.shBypass = 110;
      e.shieldRaise = 0;
      e.st = 4;
      e.t = 0;
      soundEngine.sfx('clang');
      const lang = this.Q.lang ?? getLanguage();
      this.Fx.push({
        x: e.x + 14,
        y: e.y - 96,
        s: lang === 'en' ? 'Shield Shattered!' : 'سپر شکافت!',
        l: 42,
        col: '#ffe27a',
      });
      this.sp(e.x + 14, e.y - 40, 14, '#ffe27a', 7, 20, 0, 1);
    }
    const wCfg = getEffectiveWeaponConfig(this.META.weaponTier, this.META.equippedSwordStyle);
    const maceCfg = getMaceTierByLevel(this.META.maceTier);
    const bowCfg = getBowTierByLevel(this.META.bowTier);
    const heroBonuses = getHeroLevelBonuses(this.META.heroLevel);
    const stageUpg = normalizeStageUpgrades(this.META.stageUpgrades);
    const sb = this.getSkillBonuses();
    const simurghMult = getSimurghPowerMultiplier(stageUpg.simurgh) + sb.simurghBonusMult;
    let energyGain = 0;

    if (isMelee) {
      if (this.P.wp === 1) {
        d += maceCfg.damageBonus + heroBonuses.attackBonus + stageUpg.damage + sb.maceDamageBonus;
        if (sb.maceArmorCrush && (e.tough || e.ar || e.sh || e.big)) {
          d += 2;
        }
        if (this.hasBlessing('blessing-kaveh-hammer')) d += 1;
        energyGain += maceCfg.energyBonus;
      } else {
        d += wCfg.damageBonus + heroBonuses.attackBonus + stageUpg.damage;
        if (isHeavyBreak) d += 2;
        if (this.P.combo === 3) {
          d += sb.swordFinisherBonus + (this.hasBlessing('blessing-kaveh-hammer') ? 1 : 0);
        }
        energyGain += wCfg.energyBonus + sb.swordEnergyOnHit;
        if (sb.swordFarrOnHit > 0) {
          this.farr = Math.min(100, this.farr + sb.swordFarrOnHit);
        }
      }
      if (this.hasBlessing('blessing-persepolis-edge') && this.comboCount >= 3) {
        d += 1;
      }
    } else if (isPlayerBow) {
      d += bowCfg.damageBonus + heroBonuses.attackBonus + sb.bowDamageBonus;
      energyGain += bowCfg.energyBonus + sb.bowEnergyOnHit;
      if (sb.bowLightningArc) {
        this.farr = Math.min(100, this.farr + 3);
      }
    }

    if (energyGain > 0) {
      const mult = (this.hasBlessing('blessing-farnbagh') ? 1.2 : 1) * simurghMult;
      this.P.en = Math.min(100, this.P.en + Math.ceil(energyGain * mult));
    }

    const lang = this.Q.lang ?? getLanguage();
    const isReflected = !isMelee && !isPlayerBow;
    const sealThreshold = e.big ? Math.max(8, Math.round((e.mhp || 96) * 0.18)) : 0;

    if (e.big && e.finalSeal === 1) {
      if (isReflected) {
        e.finalSeal = 2;
        e.guard = 0;
        e.st = 4;
        e.t = 0;
        e.parryGlint = 0;
        this.hs = 16;
        this.triggerShake(10, dir, 0.25);
        soundEngine.sfx('boom');
        this.spawnShockwave(e.x + 14, e.y - 110, 220, '#ffe27a', 32, 5);
        this.sp(e.x + 14, e.y - 110, 28, '#ffe27a', 8, 26, 0.08, 1);
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 210,
          s: lang === 'en' ? "Ahriman's Seal Broken! Strike the Final Blow!" : 'سپر اهریمن شکست! ضربهٔ نهایی را بزن!',
          l: 80,
          col: '#ffe27a',
        });
      } else {
        e.fl = 4;
        soundEngine.sfx('parry');
        this.hs = Math.max(this.hs, 4);
        this.sp(e.x + 14, e.y - 105, 14, '#ffe27a', 6, 16, 0.04, 1);
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 205,
          s:
            e.bt === 2
              ? lang === 'en'
                ? 'Final Seal! Reflect Void Orb with [L / Right-Click]!'
                : 'سپر پایانی! گوی جادو را با [L / راست‌کلیک] برگردان!'
              : lang === 'en'
                ? 'Final Seal! Parry Heavy Strike with [L / Right-Click]!'
                : 'سپر پایانی! ضربه سنگین را با [L / راست‌کلیک] دفع کن!',
          l: 52,
          col: '#ffe27a',
        });
        return;
      }
    }

    if (e.guard && e.guard > 0 && e.st !== 4 && e.finalSeal !== 1) {
      const canShatter =
        this.P.wp === 1 || this.P.combo === 3 || this.P.sg > 0 || this.hasBlessing('blessing-stonebreaker');
      if (canShatter) {
        e.guard = 0;
        e.st = 4;
        e.t = 0;
        e.critWindow = 140;
        this.triggerShake(10, dir, 0.2);
        this.hs = 8;
        soundEngine.sfx('boom');
        this.spawnShockwave(e.x + 14, e.y - 110, 180, '#9be8ff', 28, 4);
        this.sp(e.x + 14, e.y - 110, 28, '#bff2ff', 8, 26, 0.1, 1);
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 190,
          s: lang === 'en' ? 'Boss Armor Broken! Critical Window!' : 'زره باس شکسته شد! زمان ضربهٔ بحرانی!',
          l: 65,
          col: '#9be8ff',
        });
      } else {
        e.fl = 4;
        soundEngine.sfx('parry');
        this.sp(e.x + 14, e.y - 100, 10, '#bff2ff', 6, 14, 0.05, 1);
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 175,
          s: lang === 'en' ? 'Shield! Mace [Q], 3rd Hit, or Parry [L]' : 'سپر! گرز [Q]، ضربه سوم یا دفع [L]',
          l: 45,
          col: '#9be8ff',
        });
        d = 1;
      }
    }
    if (e.ar && e.d === -dir && e.st !== 4) d = Math.max(1, d - 1);
    if (this.P.sg > 0) d += e.tough || e.big ? 3 : 1;

    const isCounterCrit = Boolean(e.big && (e.st === 4 || (e.critWindow ?? 0) > 0));
    if (e.big && !isCounterCrit && !isReflected && (e.st === 1 || e.st === 2) && this.P.sg <= 0 && !isPlayerBow && this.P.combo < 3) {
      d = Math.max(1, Math.floor(d * 0.55));
    }
    if (e.st === 4) d = e.big ? Math.round(d * 1.95) : d * 2;

    const critChance =
      (isMelee
        ? this.P.wp === 1
          ? sb.maceCritChance
          : sb.swordCritChance
        : isPlayerBow
          ? sb.bowCritChance
          : 0) + (this.hasBlessing('blessing-forest-fang') ? 0.06 : 0);
    let isCrit = isCounterCrit;
    if (isCounterCrit) {
      d = Math.round(d * (isMelee ? 1.55 : isPlayerBow ? 1.35 : 1.75));
    } else if ((isMelee || isPlayerBow) && critChance > 0 && Math.random() < critChance) {
      d = e.big ? Math.round(d * 1.45) : Math.round(d * 2);
      isCrit = true;
    }

    if (e.big) {
      const bossCap = isReflected
        ? isCounterCrit
          ? 14
          : 10
        : isPlayerBow
          ? isCounterCrit
            ? 9
            : isCrit
              ? 6
              : 4
          : isCounterCrit
            ? 15 + (this.P.wp === 1 && this.P.combo === 2 ? 1 : 0) + (this.P.sg > 0 ? 1 : 0)
            : (isCrit ? 9 : 6) +
              (this.P.wp === 1 && this.P.combo === 2 ? 1 : 0) +
              (this.P.sg > 0 ? 1 : 0);
      const rawBossDmg = isPlayerBow ? Math.round(d * 0.78) : d;
      d = Math.min(Math.min(isCounterCrit ? 17 : 12, bossCap), Math.max(1, rawBossDmg));
    }

    if (isMelee && this.P.wp === 1 && !e.big && e.st !== 4 && sb.maceStunChance > 0 && Math.random() < sb.maceStunChance) {
      e.st = 4;
      e.t = 0;
      this.Fx.push({ x: e.x + 14, y: e.y - 108, s: lang === 'en' ? 'Stunned!' : 'گیج شد!', l: 38, col: '#ffb84d' });
    }

    if (e.big && !e.finalSeal && e.hp - d <= sealThreshold) {
      e.hp = sealThreshold;
      e.finalSeal = 1;
      e.guard = 999;
      e.critWindow = 0;
      e.st = 0;
      e.t = 0;
      e.cw = 12;
      e.fl = 6;
      soundEngine.sfx('bell');
      this.hs = 12;
      this.triggerShake(10, dir, 0.25);
      this.spawnShockwave(e.x + 14, e.y - 105, 220, '#ffe27a', 32, 5);
      this.sp(e.x + 14, e.y - 105, 24, '#ffe27a', 7, 22, 0.05, 1);
      this.Fx.push({
        x: e.x + 14,
        y: e.y - 210,
        s:
          e.bt === 2
            ? lang === 'en'
              ? 'Final Seal! Reflect Orb or Strike with [L / Right-Click]!'
              : 'سپر پایانی! با [L / راست‌کلیک] گوی یا ضربه را دفع کن!'
            : lang === 'en'
              ? 'Final Seal! Parry Heavy Attack with [L / Right-Click]!'
              : 'سپر پایانی! حملهٔ سنگین را با [L / راست‌کلیک] دفع کن!',
        l: 85,
        col: '#ffe27a',
      });
      this.emitHud();
      return;
    }

    this.comboCount++;
    this.comboTimer = 210;
    this.combatTensionTimer = Math.max(this.combatTensionTimer, 200);
    this.triggerComboMilestoneFeedback(this.comboCount);
    const stats = this.ensureStats();
    if (this.comboCount > stats.bestCombo) {
      stats.bestCombo = this.comboCount;
    }
    if (this.comboCount >= 3) {
      this.P.en = Math.min(100, this.P.en + 2);
    }
    this.emitHud();

    soundEngine.sfx(isPlayerBow ? 'arrow_hit' : this.P.wp === 1 ? 'mace_hit' : 'sword_hit');
    e.hp -= d;
    const bruteHyperArmor = e.ty === 'b' && e.st === 1 && !isHeavyBreak && this.P.wp !== 1 && this.P.combo < 3 && this.P.sg <= 0;
    e.kb = e.big || bruteHyperArmor ? 0 : dir * kb;
    e.fl = 6;
    if (!e.big && e.hp > 0 && isMelee) {
      e.comboReact = (e.comboReact ?? 0) + 1;
      const canGuardReact = (!e.ty || e.ty === 'c' || e.ty === 'k') && (this.gameMode === 'arena' || this.LV >= 1);
      if (canGuardReact && e.comboReact >= 2 && (e.shieldCd ?? 0) <= 0 && e.st === 0) {
        e.shieldRaise = 42 + Math.min(24, this.LV * 4);
        e.shieldCd = Math.max(65, 130 - this.LV * 9);
        e.comboReact = 0;
      }
    }
    this.sp(
      e.x + 14,
      e.y - 40,
      isCounterCrit ? 24 : isCrit ? 18 : 10,
      isCounterCrit ? '#fff3a8' : isCrit ? '#ffe87a' : this.P.sg > 0 ? '#ffd27a' : wCfg.visualTier.edgeColor,
      isCounterCrit ? 9 : isCrit ? 8 : 7,
      isCounterCrit ? 22 : 16,
      0.1,
      1
    );
    if (isCounterCrit) {
      this.triggerShake(7.2, dir, 0.18);
      this.Fx.push({
        x: e.x + 14,
        y: e.y - 104,
        s: lang === 'en' ? `Counter Crit! -${d}` : `ضربه بحرانی ضدحمله! -${d}`,
        l: 42,
        col: '#ffe87a',
      });
    } else if (isCrit) {
      this.triggerShake(5.5, dir, 0.12);
      this.Fx.push({
        x: e.x + 14,
        y: e.y - 98,
        s: lang === 'en' ? `Critical! -${d}` : `ضربه بحرانی! -${d}`,
        l: 36,
        col: '#ffe87a',
      });
    } else if (this.P.sg > 0 || d >= 2) {
      this.Fx.push({ x: e.x + 14, y: e.y - 90, s: `-${d}`, l: 30, col: '#ffd27a' });
    }
    if (this.comboCount >= 7) {
      this.award('combo-master');
    }
    if (e.hp <= 0) {
      e.dead = 1;
      e.t = 0;
      this.alive--;
      stats.totalKills++;
      this.streakNoHitKills++;
      if (this.streakNoHitKills > stats.bestNoHitKills) {
        stats.bestNoHitKills = this.streakNoHitKills;
      }
      this.saveMeta();
      if (this.gameMode === 'campaign') {
        this.advanceQuestProgress('slay', 1);
      }
      if (this.streakNoHitKills >= 6) {
        this.award('untouched-warrior');
      }
      if (stats.totalKills >= 25) {
        this.award('shadow-slayer');
      }
      if (e.big) {
        const dlg = getLocalizedBossDialogue(e.bt || 0, lang);
        if (!this.tookDamageInBossFight) {
          this.award('flawless-boss');
        }
        this.award(
          `boss-defeat-${e.bt || 0}`,
          lang === 'en' ? `Defeat ${dlg.name}` : `شکست ${dlg.name}`
        );
        if (this.gameMode !== 'timeattack') {
          this.META.shards += 1;
          this.saveMeta();
        }
        this.EA = [];
        this.Rk = [];
        this.WV = [];
        this.bossVictory = {
          active: true,
          bossType: e.bt || 0,
          bossName: dlg.name,
          x: e.x + 14,
          y: e.y,
          elapsed: 0,
          duration: 170,
        };
        this.spawnShockwave(e.x + 14, e.y - 95, 360, '#ffe27a', 54, 7);
        this.spawnStoryBeam(
          e.x + 14,
          '#ffe27a',
          110,
          66,
          this.gameMode === 'timeattack'
            ? lang === 'en'
              ? `✦ ${dlg.name} Defeated`
              : `✦ ${dlg.name} شکست خورد`
            : lang === 'en'
              ? `✦ ${dlg.name} Defeated (+1 Shard)`
              : `✦ ${dlg.name} شکست خورد (+۱ قطعه)`
        );
        this.sp(e.x + 14, e.y - 90, 48, '#ffe99c', 10, 46, -0.02, 1);
        this.sp(e.x + 14, e.y - 90, 26, '#7fe8ff', 8, 38, -0.04, 1);
        soundEngine.sfx('bell');
        this.joyTimer = 160;
        if (e.bt !== 2) soundEngine.say(dlg.defeat, 'narrator', true);
      }
      this.sp(e.x + 14, e.y - 40, 40, '#8a4bd8', 9, 40, 0.05, 1);
      soundEngine.sfx('boom');
      if (!e.big) this.hs = 3;
      this.triggerShake(e.big ? 11.5 : e.tough ? 8.2 : 5.6, dir, 0.25);
      const killSimurghMult =
        getSimurghPowerMultiplier(normalizeStageUpgrades(this.META.stageUpgrades).simurgh) + sb.simurghBonusMult;
      this.P.en = Math.min(100, this.P.en + Math.round((e.big ? 40 : e.tough ? 26 : 18) * killSimurghMult));
      if (isMelee && this.P.wp === 0 && sb.swordVampHeal) {
        this.farr = Math.min(100, this.farr + 8);
        this.swordVampKills++;
        if (this.swordVampKills >= 5) {
          this.swordVampKills = 0;
          const maxHp = this.getMaxHp();
          if (this.P.hp < maxHp) {
            this.P.hp = Math.min(maxHp, this.P.hp + 1);
            this.Fx.push({
              x: this.P.x + 12,
              y: this.P.y - 74,
              s: lang === 'en' ? '+1 HP (Blade Harvest)' : '+۱ جان (خون‌بهای تیغ)',
              l: 46,
              col: '#ff96a8',
            });
          }
        }
      }
      if (e.big && this.gameMode !== 'arena') {
        this.META.lightOrbs = (this.META.lightOrbs ?? 0) + 2;
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 135,
          s: lang === 'en' ? '+2 Light Orbs' : '+۲ گوهر نور',
          l: 80,
          col: '#ffe27a',
        });
        this.saveMeta();
      }
      const n = e.big ? 10 : e.tough ? 6 : 3;
      const v = (e.big ? 50 : e.tough ? 25 : 12) / n;
      for (let i = 0; i < n; i++) {
        this.Orb.push({
          x: e.x + 14,
          y: e.y - 40,
          vx: (Math.random() - 0.5) * 8,
          vy: -Math.random() * 6 - 1,
          v,
          l: 0,
        });
      }
      const xpReward = e.big
        ? 140 + (e.bt || 0) * 24 + this.LV * 14
        : e.must
          ? 48 + this.LV * 9
          : e.tough
            ? 30 + this.LV * 6
            : 16 + this.LV * 4;
      this.addScore(e.big ? 750 + (e.bt || 0) * 140 : e.must ? 180 : e.tough ? 110 : 55);
      this.grantXp(xpReward, e.x + 14, e.y - 54);
      if (this.gameMode === 'arena') {
        this.arenaKills++;
        const baseScore = e.big ? 650 : e.tough ? 150 : e.ty === 'k' || e.ty === 'm' ? 120 : 80;
        const comboMult = 1 + Math.min(3, Math.floor(this.comboCount / 3) * 0.25);
        const waveMult = 1 + (this.arenaWave - 1) * 0.08;
        const pts = Math.round(baseScore * comboMult * waveMult * (this.isAdv() ? 1.25 : 1));
        this.arenaScore += pts;
        this.arenaMaxCombo = Math.max(this.arenaMaxCombo, this.comboCount);
        this.Fx.push({ x: e.x + 14, y: e.y - 78, s: `+${pts}`, l: 42, col: '#ffe27a' });
        this.emitHud();
      } else if (this.gameMode === 'timeattack') {
        this.timeAttackKills++;
        this.emitHud();
      }
    }
  }

  private narrProgress(): void {
    if (this.phase !== 'play') return;
    const lang = this.Q.lang ?? getLanguage();
    const l = LEVELS[this.LV];
    const pct = this.P.x / Math.max(1, l.len);
    const lines = getLocalizedLevelStoryBeats(this.LV, lang);
    if (this.storyStage !== this.LV) {
      this.storyStage = this.LV;
      this.storyMilestones = {};
      this.lowHpWarn = 0;
      if (lines?.[0]) soundEngine.say(lines[0], 'narrator');
    }
    if (lines?.[1] && pct > 0.42 && !this.storyMilestones.mid) {
      this.storyMilestones.mid = 1;
      soundEngine.say(lines[1], 'narrator');
    }
    if (lines?.[2] && pct > 0.78 && !this.storyMilestones.late) {
      this.storyMilestones.late = 1;
      soundEngine.say(lines[2], 'narrator');
    }
    if (this.P.hp <= 2 && !this.lowHpWarn) {
      this.lowHpWarn = 1;
      if (this.P.hp === 1) {
        soundEngine.sfx('danger');
        this.sayOnce(
          'low-hp-1',
          lang === 'en'
            ? 'Warning! Only one heart remains. Rely on your shield and Divine Farr.'
            : 'هشدار! آخرین جان تو باقی است. از سپر و فرّ ایزدی بهره ببر.',
          'narrator',
          true
        );
      } else {
        this.sayOnce(
          'low-hp-2',
          lang === 'en'
            ? 'Your vitality is fading; advance with precision and timing.'
            : 'جانت رو به کاهش است؛ با دقت و زمان‌بندی پیش برو.',
          'narrator',
          false
        );
      }
    }

    if (
      this.gameMode === 'campaign' &&
      !this.activeDialogue &&
      !this.bossVictory?.active &&
      !this.activeFountainCutscene &&
      this.activePuzzleLevel === null &&
      !this.pendingStageClear
    ) {
      const cr = CROSSROADS_BY_LEVEL[this.LV];
      const bossActive = this.E.some((e) => e.big && e.act && !e.dead);
      if (
        cr &&
        !(this.META.completedDialogues ?? []).includes(cr.encounterId) &&
        !bossActive &&
        ((pct >= cr.triggerPct && this.P.g) || pct >= 0.82)
      ) {
        this.openStoryCrossroad(cr.encounterId);
      }
    }
  }

  private openStoryCrossroad(encounterId: string): void {
    const lang = this.Q.lang ?? getLanguage();
    const node = buildLocalizedReactiveDialogueNode(
      encounterId,
      this.META.storyFlags ?? [],
      this.META.trust,
      lang
    );
    if (!node) return;
    this.keys = {};
    this.pr = {};
    this.bowAiming = false;
    this.bowPendingRelease = false;
    this.dialogueState = 'OPENING';
    this.activeDialogue = { sequenceId: this.nextDialogueSeqId++, encounterId, node };
    soundEngine.sfx('bell');
    this.emitHud();
  }

  private snapCameraToPlayer(): void {
    const isArena = this.gameMode === 'arena';
    const centerFrac = isArena ? 0.48 : 0.4;
    const vertScale = isArena ? 0.55 : 0.78;
    const maxCamX = Math.max(0, this.LEN - W);

    this.camAnchorX = this.P.x + this.P.w * 0.5;
    this.camAnchorY = this.P.y;
    this.camLookAheadX = this.P.f * (isArena ? 18 : 54);
    this.cam = Math.max(0, Math.min(maxCamX, this.camAnchorX - W * centerFrac + this.camLookAheadX));
    this.prevCam = this.cam;
    this.prevStepCamX = this.cam;
    this.camVelX = 0;
    this.camSmoothVelX = 0;
    this.camSmoothVx = 0;
    this.camSmoothVy = 0;
    this.camY = Math.max(-320, Math.min(125, (this.camAnchorY - GY) * vertScale));
    this.prevStepCamY = this.camY;
  }

  private smoothDampStep(
    current: number,
    target: number,
    velocity: number,
    omega: number
  ): [number, number] {
    const dt = 1 / 60;
    const x = omega * dt;
    const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = current - target;
    const temp = (velocity + omega * change) * dt;
    const nextVel = (velocity - omega * temp) * exp;
    const nextVal = target + (change + temp) * exp;
    return [nextVal, nextVel];
  }

  private updateSmartCamera(): void {
    const isArena = this.gameMode === 'arena';
    const centerFrac = isArena ? 0.48 : 0.4;
    const vertScale = isArena ? 0.55 : 0.78;
    const maxCamX = Math.max(0, this.LEN - W);

    const playerCx = this.P.x + this.P.w * 0.5;
    const playerY = this.P.y;

    // 1. Horizontal Motion Buffer (Deadzone): prevents camera jitter on micro-steps/turnarounds
    const bufferHalfX = isArena ? 40 : 32;
    const dx = playerCx - this.camAnchorX;
    if (Math.abs(dx) > bufferHalfX) {
      this.camAnchorX = playerCx - Math.sign(dx) * bufferHalfX;
      this.camAnchorX += (playerCx - this.camAnchorX) * 0.16;
    } else if (Math.abs(this.P.vx) < 0.45 || dx * this.P.vx > 0) {
      this.camAnchorX += dx * 0.045;
    }

    // 2. Smoothed Directional + Velocity + Boss Framing Lookahead
    // Scale directional bias by horizontal movement speed so quick tap-turns never whip the backdrop
    const moveFactor = Math.min(1, 0.42 + Math.abs(this.P.vx) * 0.14);
    const dirLead = this.P.f * (isArena ? 16 : 56) * moveFactor;
    const velLead = Math.max(-78, Math.min(78, this.P.vx * (isArena ? 4.2 : 9.8)));
    const dashLead = this.P.dash > 0 ? this.P.f * 32 : 0;

    let bossLead = 0;
    if (!isArena) {
      for (const e of this.E) {
        if (e.big && e.act && !e.dead) {
          const distToBoss = e.x + 28 - playerCx;
          if (Math.abs(distToBoss) < 760) {
            bossLead = Math.max(-68, Math.min(68, distToBoss * 0.18));
          }
          break;
        }
      }
    }

    const desiredLook = dirLead + velLead + dashLead + bossLead;
    const isReversing = desiredLook * this.camLookAheadX < 0;
    const lookRate = isReversing ? 0.036 : 0.072;
    this.camLookAheadX += (desiredLook - this.camLookAheadX) * lookRate;

    // 3. Vertical Motion Buffer + Asymmetric Fall/Climb Tracking
    const upBuf = 44;
    const downBuf = 24;
    if (this.P.g) {
      this.camAnchorY += (playerY - this.camAnchorY) * 0.11;
    } else if (playerY < this.camAnchorY - upBuf) {
      this.camAnchorY += (playerY + upBuf - this.camAnchorY) * 0.16;
    } else if (playerY > this.camAnchorY + downBuf) {
      const fallUrgency = this.P.vy > 5 ? 0.25 : 0.14;
      this.camAnchorY += (playerY - downBuf - this.camAnchorY) * fallUrgency;
    }

    // 4. Critically Damped Interpolation (cinematic ease-in/ease-out with zero overshoot)
    const targetCamX = Math.max(0, Math.min(maxCamX, this.camAnchorX - W * centerFrac + this.camLookAheadX));
    const targetCamY = Math.max(-320, Math.min(125, (this.camAnchorY - GY) * vertScale));

    const omegaX = isArena ? 6.0 : this.P.dash > 0 ? 9.2 : 7.4;
    const [nextCamX, nextVx] = this.smoothDampStep(this.cam, targetCamX, this.camSmoothVx, omegaX);
    const clampedX = Math.max(0, Math.min(maxCamX, nextCamX));
    this.camSmoothVx = clampedX !== nextCamX ? 0 : nextVx;
    this.cam = clampedX;

    const omegaY = !this.P.g && this.P.vy > 5.5 ? 8.2 : 6.0;
    const [nextCamY, nextVy] = this.smoothDampStep(this.camY, targetCamY, this.camSmoothVy, omegaY);
    const clampedY = Math.max(-320, Math.min(125, nextCamY));
    this.camSmoothVy = clampedY !== nextCamY ? 0 : nextVy;
    this.camY = clampedY;
  }

  private step(): void {
    this.prevStepCamX = this.cam;
    this.prevStepCamY = this.camY;
    this.tick++;
    if (this.joyTimer > 0) this.joyTimer--;
    let swWrite = 0;
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * 0.14;
      sw.l--;
      if (sw.l > 0) this.shockwaves[swWrite++] = sw;
    }
    this.shockwaves.length = swWrite;

    let sbWrite = 0;
    for (let i = 0; i < this.storyBeams.length; i++) {
      const b = this.storyBeams[i];
      b.l--;
      if (b.l > 0) this.storyBeams[sbWrite++] = b;
    }
    this.storyBeams.length = sbWrite;

    for (const rp of this.reactiveProps) {
      if (rp.flash > 0) rp.flash--;
      if (rp.shake > 0) rp.shake = Math.max(0, rp.shake - 0.5);
    }
    for (const bw of this.breakableWalls) {
      if (bw.flash > 0) bw.flash--;
      if (bw.shake > 0) bw.shake = Math.max(0, bw.shake - 0.5);
    }
    for (const cc of this.collapsibleColumns) {
      if (cc.flash > 0) cc.flash--;
      if (cc.shake > 0) cc.shake = Math.max(0, cc.shake - 0.5);
      if (cc.collapsed && cc.collapseProgress < 1) {
        const prevP = cc.collapseProgress;
        cc.collapseProgress = Math.min(1, cc.collapseProgress + 0.052);
        const baseY = cc.y + cc.h;
        const pivotX = cc.fallDir > 0 ? cc.x + cc.w : cc.x;
        const bridgeX = cc.fallDir > 0 ? pivotX : pivotX - cc.h;
        if (!cc.bridgeSolid && cc.collapseProgress >= 0.72) {
          const bridgeSolid = [bridgeX, baseY - 6, cc.h, cc.w];
          cc.bridgeSolid = bridgeSolid;
          this.S.push(bridgeSolid);
        }
        if (prevP < 0.92 && cc.collapseProgress >= 0.92) {
          this.triggerShake(10.5, cc.fallDir * 0.5, 1);
          this.hs = Math.max(this.hs, 5);
          soundEngine.sfx('boom');
          const impactX = bridgeX + cc.h * 0.65;
          this.spawnShockwave(impactX, baseY - 6, 170, '#ffe27a', 32, 5);
          for (let dStep = 0; dStep < 3; dStep++) {
            this.sp(bridgeX + cc.h * (0.25 + dStep * 0.3), baseY - 6, 12, '#dcc08a', 7, 30, 0.16, 0);
          }
          this.spawnBiomeDebris(impactX, baseY - 10, 14, this.getBiomeDebrisMaterial(), cc.fallDir * 1.8, 1.15);
          this.weather.applyImpulse(impactX, baseY - 18, this.cam, 185, 3.6);
          for (const e of this.E) {
            if (!e.dead && !e.big && e.x + 14 >= bridgeX - 18 && e.x + 14 <= bridgeX + cc.h + 18 && Math.abs(e.y - baseY) < 75) {
              this.hitE(e, 4, cc.fallDir, 10);
            }
          }
        }
      }
    }

    let ptWrite = 0;
    for (let i = 0; i < this.Pt.length; i++) {
      const p = this.Pt[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      p.vx *= 0.97;
      p.l--;
      if (p.l > 0) {
        this.Pt[ptWrite++] = p;
      } else if (this.ptPool.length < 360) {
        this.ptPool.push(p);
      }
    }
    this.Pt.length = ptWrite;

    let debWrite = 0;
    for (let i = 0; i < this.debris.length; i++) {
      const d = this.debris[i];
      d.life--;
      if (!d.settled) {
        d.vy += 0.42;
        d.vx *= 0.985;
        d.x += d.vx;
        d.y += d.vy;
        d.rot += d.vRot;
        if (d.vy > 0 && hasWalkableGroundAt(this.S, d.x)) {
          const floorY = getGroundYAt(this.S, d.x);
          if (d.y >= floorY - d.h * 0.35) {
            d.y = floorY - d.h * 0.35;
            if (d.bounces < 2 && Math.abs(d.vy) > 2.2) {
              d.vy = -d.vy * 0.34;
              d.vx *= 0.65;
              d.vRot *= 0.55;
              d.bounces++;
            } else {
              d.vy = 0;
              d.vx = 0;
              d.vRot = 0;
              d.settled = true;
            }
          }
        }
      }
      if (d.life > 0 && d.y < H + 260) {
        this.debris[debWrite++] = d;
      } else if (this.debrisPool.length < 140) {
        this.debrisPool.push(d);
      }
    }
    this.debris.length = debWrite;

    let ghWrite = 0;
    for (let i = 0; i < this.gh.length; i++) {
      const g = this.gh[i];
      g.a -= 0.05;
      if (g.a > 0) this.gh[ghWrite++] = g;
    }
    this.gh.length = ghWrite;
    this.shk *= 0.83;
    if (this.shk < 0.08) this.shk = 0;
    this.shkX *= 0.78;
    this.shkY *= 0.78;
    if (this.shk > 0.1) this.shkPhase += 0.72;
    this.ban--;
    if (this.bnT > 0) this.bnT--;

    this.zoom += (this.zoomTarget - this.zoom) * 0.18;
    if (Math.abs(this.zoomTarget - this.zoom) < 0.001) this.zoom = this.zoomTarget;

    if (this.phase === 'intro') {
      if (this.tick % 3 === 0) {
        this.sp(this.cam + Math.random() * W, GY - Math.random() * 150, 1, '#ffb347', 1, 70, -0.02, 1);
      }
      const dtSec = 1 / 60;
      const introBeats = getLocalizedIntroBeats(this.Q.lang ?? getLanguage());
      const voiceMode = Boolean(this.Q.narr && this.Q.narrMode !== 'subtitles' && !soundEngine.isMuted());
      if (this.introBeatIdx < introBeats.length) {
        const beat = introBeats[this.introBeatIdx];
        const key = String(beat.start);
        if (this.introTimeSec < beat.start) {
          this.introTimeSec = Math.min(beat.start, this.introTimeSec + dtSec);
        }
        if (this.introTimeSec >= beat.start) {
          if (!this.introSaid[key]) {
            this.introSaid[key] = 1;
            this.introBeatWallStart = performance.now();
            this.introBeatMaxProgress = 0;
            const targetDurationMs = Math.round((beat.end - beat.start) * 1000);
            soundEngine.say(beat.text, beat.speaker, true, { targetDurationMs });
            if (introBeats[this.introBeatIdx + 1]) {
              soundEngine.prefetch(
                introBeats[this.introBeatIdx + 1].text,
                introBeats[this.introBeatIdx + 1].speaker
              );
            }
          }
          if (!voiceMode) {
            this.introTimeSec += dtSec;
            if (this.introTimeSec >= beat.end) {
              this.introTimeSec = beat.end;
              this.introBeatIdx++;
            }
          } else {
            const sync = soundEngine.getPlaybackSyncState();
            const matchesBeat = sync.text === beat.text;
            const elapsedWallSec = (performance.now() - this.introBeatWallStart) / 1000;
            if (elapsedWallSec > 20) {
              this.introTimeSec = beat.end;
              this.introBeatIdx++;
            } else if (matchesBeat && sync.isLoading) {
              this.introTimeSec = Math.min(beat.start + 0.65, this.introTimeSec + dtSec * 0.14);
            } else if (matchesBeat && sync.isSpeaking) {
              let p = sync.progress;
              if (p <= 0 && sync.durationMs > 0 && sync.startedAt > 0) {
                p = Math.max(0, Math.min(0.98, (performance.now() - sync.startedAt) / sync.durationMs));
              } else if (p <= 0) {
                p = Math.min(0.92, elapsedWallSec / Math.max(1, beat.end - beat.start));
              }
              this.introBeatMaxProgress = Math.max(this.introBeatMaxProgress, Math.min(0.992, p));
              const targetT = beat.start + this.introBeatMaxProgress * (beat.end - beat.start);
              this.introTimeSec += (targetT - this.introTimeSec) * 0.18;
              this.introTimeSec = Math.max(beat.start, Math.min(beat.end - 0.04, this.introTimeSec));
            } else if (elapsedWallSec > 0.35) {
              // Speech completed or gracefully fell back -> finish beat cleanly
              this.introTimeSec += dtSec * 1.25;
              if (this.introTimeSec >= beat.end) {
                this.introTimeSec = beat.end;
                this.introBeatIdx++;
              }
            } else {
              this.introTimeSec = Math.min(beat.start + 0.25, this.introTimeSec + dtSec * 0.6);
            }
          }
        }
      } else {
        this.introTimeSec += dtSec;
      }
      return;
    }

    this.updateSmartCamera();

    if (this.Q.weather !== 0) {
      const bossActive = this.E.some((e) => e.big && e.act && !e.dead);
      const ev = this.trialEvent;
      let windOverride: number | undefined;
      let gustBoost = 0;
      if (ev.kind === 'lut_sandstorm') {
        if (ev.phase === 'warn') gustBoost = 0.25;
        else if (ev.phase === 'active') {
          windOverride = ev.windDir * 5.2;
          gustBoost = 0.65;
        }
      } else if (ev.kind === 'alborz_blizzard') {
        if (ev.phase === 'warn') gustBoost = 0.25;
        else if (ev.phase === 'active') {
          windOverride = ev.windDir * 3.8;
          gustBoost = 0.55;
        }
      } else if (ev.kind === 'damavand_eruption' && ev.phase === 'active') {
        gustBoost = 0.45;
      } else if (ev.kind === 'hyrcanian_mist_vines' && ev.phase === 'active') {
        gustBoost = 0.22;
      }
      this.weather.step(this.tick, this.cam, bossActive ? 1 : 0, windOverride, gustBoost);
    }

    if (this.activeDialogue || this.activePuzzleLevel !== null || this.activeFountainCutscene !== null) {
      if (this.phase === 'play') {
        soundEngine.musicMode('game');
        soundEngine.setCombatIntensity(false, 0.04);
      }
      return;
    }
    if (this.phase !== 'play') return;

    if (this.gameMode === 'arena') {
      this.stepArena();
    } else if (this.gameMode === 'timeattack') {
      this.timeAttackTicks++;
      this.stepTrialEvent();
    } else {
      this.narrProgress();
      this.stepTrialEvent();
      if (this.pendRes) {
        this.pendRes = 0;
        this.respawnFromSave();
        return;
      }
    }

    const sb = this.getSkillBonuses();
    if (this.combatTensionTimer > 0) this.combatTensionTimer--;
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) {
        this.comboCount = 0;
        this.emitHud();
      }
    }
    if ((this.P.clingCd ?? 0) > 0) {
      this.P.clingCd = (this.P.clingCd ?? 0) - 1;
    }
    for (let rIdx = 0; rIdx < this.ropes.length; rIdx++) {
      if (this.P.clingKind === 'rope' && this.P.clingIdx === rIdx) continue;
      const r = this.ropes[rIdx];
      r.swingPhase += r.speed ?? 0.036;
      const nextAng = Math.sin(r.swingPhase) * (r.swingAmp ?? 0.34);
      r.angVel = nextAng - r.ang;
      r.ang = nextAng;
    }

    const bossActive = this.E.some((e) => e.big && e.act && !e.dead);
    if (bossActive) {
      soundEngine.musicMode('boss');
      soundEngine.setCombatIntensity(true, 1);
    } else {
      let engagedCount = 0;
      let activelyStriking = false;
      for (const e of this.E) {
        if (e.dead || e.big) continue;
        const dx = Math.abs(e.x + 14 - (this.P.x + 12));
        const dy = Math.abs(e.y - this.P.y);
        if ((dx < 440 && dy < 190) || (e.st > 0 && dx < 620)) {
          engagedCount++;
          if (e.st === 1 || e.st === 2 || e.fl > 0) activelyStriking = true;
        }
      }
      const inCombat = engagedCount > 0 || this.combatTensionTimer > 0 || this.EA.length > 0;
      if (engagedCount > 0) {
        this.combatTensionTimer = Math.max(this.combatTensionTimer, 90);
      }
      const combatIntensity = inCombat
        ? Math.min(1, 0.36 + engagedCount * 0.18 + (activelyStriking ? 0.18 : 0) + (this.P.sg > 0 ? 0.15 : 0))
        : 0;
      soundEngine.musicMode('game');
      soundEngine.setCombatIntensity(inCombat, combatIntensity);
    }

    if (this.hs > 0) {
      this.hs--;
      return;
    }

    this.rewinding = Boolean(this.keys.rw && this.farr > 0 && this.hist.length);
    if (this.rewinding) {
      const snap = this.hist.pop()!;
      Object.assign(this.P, snap);
      this.farr = Math.max(0, this.farr - 0.45);
      this.inv = Math.max(this.inv, 2);
      if (this.tick % 3 === 0) this.sp(this.P.x + 12, this.P.y - 30, 2, '#7fb4ff', 2, 16, 0, 1);
      return;
    }
    const stageUpgradesNow = normalizeStageUpgrades(this.META.stageUpgrades);
    const farrMult =
      (1 +
        stageUpgradesNow.health * 0.2 +
        (this.hasBlessing('blessing-derafsh') ? 0.15 : 0) +
        (this.hasBlessing('blessing-lut-gem') ? 0.12 : 0)) *
      sb.farrRegenMult;
    this.farr = Math.min(100, this.farr + 0.2 * farrMult);
    this.hist.push({
      x: this.P.x,
      y: this.P.y,
      vx: this.P.vx,
      vy: this.P.vy,
      hp: this.P.hp,
      f: this.P.f,
    });
    if (this.hist.length > 540) this.hist.shift();

    const mv = this.P.lock > 0 ? 0 : (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    this.P.dcd--;
    this.P.pcd--;
    this.inv--;
    this.P.chain--;
    if (this.P.fl > 0) this.P.fl--;
    this.P.bcd--;
    if (this.P.sh > 0) this.P.sh--;
    if (this.P.sg > 0) this.P.sg--;

    if (this.pr.wpn) {
      const lang = this.Q.lang ?? getLanguage();
      if (this.P.ab.gz) {
        this.P.wp = 1 - this.P.wp;
        this.P.at = 0;
        this.P.combo = 0;
        this.P.chain = 0;
        this.Fx.push({
          x: this.P.x + 12,
          y: this.P.y - 72,
          s: lang === 'en' ? (this.P.wp ? 'Ox-Headed Mace' : 'Sword') : this.P.wp ? 'گرز گاوسار' : 'شمشیر',
          l: 40,
        });
      } else {
        this.Fx.push({
          x: this.P.x + 12,
          y: this.P.y - 72,
          s: lang === 'en' ? 'Mace not unlocked yet' : 'گرز را هنوز نداری',
          l: 50,
        });
      }
    }

    if (this.pr.dash && this.P.dcd <= 0 && (this.P.g || this.P.ad || this.P.clingKind) && this.P.dash <= 0) {
      if (this.P.clingKind) {
        this.P.clingKind = null;
        this.P.clingIdx = -1;
        this.P.clingCd = 16;
      }
      if (this.P.crouch && this.canStandFromCrouch()) {
        this.P.crouch = false;
        this.P.h = 50;
      }
      this.P.ab.dash = 1;
      soundEngine.sfx('dash');
      if (mv) this.P.f = mv;
      this.P.dash = 13;
      this.P.dcd = getEffectiveDashCooldown(normalizeStageUpgrades(this.META.stageUpgrades).dash, sb.dashCdReduction);
      this.perfectDashAwarded = false;
      if (!this.P.g) this.P.ad = 0;
      this.P.at = 0;
      this.P.combo = 0;
      this.P.heavyCharge = 0;
      this.P.heavyStrike = 0;
      if (sb.dashStunShock) {
        for (const en of this.E) en.fh = 0;
      }
      this.sp(this.P.x + 12, this.P.y - 4, 8, '#ffe9a8', 4, 16, 0, 1);
    }

    if (this.dropThroughTicks > 0) {
      this.dropThroughTicks--;
      if (this.P.y > this.dropThroughMaxY + 46 || this.P.vy < -1) {
        this.dropThroughTicks = 0;
      }
    }

    const nearLadderOrPoleTop =
      this.P.g &&
      this.keys.down &&
      (this.ladders.some((ld) => Math.abs(this.P.x + this.P.w * 0.5 - ld.x) <= (ld.w ?? 32) * 0.65 + 10 && Math.abs(this.P.y - ld.y) <= 14) ||
        this.pipes.some((p) => p.kind === 'v' && Math.abs(this.P.x + this.P.w * 0.5 - p.x) <= 28 && Math.abs(this.P.y - p.y) <= 14));

    // Crouch (Down button/key) & Stand up (Up button/key) with headroom safety
    if (!this.P.clingKind && this.P.dash <= 0) {
      if (this.P.g) {
        if ((this.pr.down || (this.keys.down && !this.P.crouch && !this.bowAiming && !this.keys.atk)) && !nearLadderOrPoleTop) {
          if (!this.P.crouch) {
            this.P.crouch = true;
            this.P.h = 28;
            this.sp(this.P.x + 12, this.P.y - 2, 4, '#d9c094', 1.8, 12, 0.08, 0);
          }
        } else if (this.P.crouch && this.pr.up) {
          if (this.canStandFromCrouch()) {
            this.P.crouch = false;
            this.P.h = 50;
          }
          // ArrowUp / KeyW sets both pr.up and pr.jump on desktop; keep Up strictly for standing up from crouch
          if (!this.pr.space) {
            this.pr.jump = 0;
          }
        }
      } else if (this.P.crouch && this.P.cy <= 0 && this.canStandFromCrouch()) {
        this.P.crouch = false;
        this.P.h = 50;
      }
    } else if (this.P.clingKind && this.P.crouch) {
      this.P.crouch = false;
      this.P.h = 50;
    }

    // One-way platform drop: Ctrl (drop key) OR holding Down + pressing Jump while standing on semi-solid platform
    const wantPlatformDrop =
      this.pr.drop ||
      (this.keys.drop && this.P.g && this.dropThroughTicks <= 0) ||
      (this.keys.down && this.pr.jump && this.P.g && !nearLadderOrPoleTop && this.dropThroughTicks <= 0);

    let droppedFromPlatform = false;
    if (!this.P.clingKind && wantPlatformDrop && this.P.dash <= 0) {
      const oneWayY = this.getOneWaySupportYUnderFeet();
      if (oneWayY !== null) {
        droppedFromPlatform = true;
        this.dropThroughMaxY = oneWayY;
        this.dropThroughTicks = 20;
        this.passThroughTicks = 18;
        this.passThroughKind = 'down';
        if (this.P.crouch && this.canStandFromCrouch()) {
          this.P.crouch = false;
          this.P.h = 50;
        }
        this.P.y += 3;
        this.P.vy = Math.max(this.P.vy, 3.8);
        this.P.g = false;
        this.P.cy = 0;
        this.pr.jump = 0;
        this.P.jb = 0;
        this.spawnShockwave(this.P.x + 12, oneWayY, 28, '#8ef0ff', 14, 2);
        this.sp(this.P.x + 12, oneWayY, 9, '#8ef0ff', 2.6, 18, 0.03, 1);
        this.sp(this.P.x + 12, oneWayY, 4, '#ffe69a', 1.8, 14, 0.04, 0);
      }
    }

    if (this.pr.jump && !droppedFromPlatform && !this.P.clingKind) this.P.jb = 9;
    this.P.jb--;
    if (!this.P.clingKind && this.P.jb > 0 && this.P.dash <= 0) {
      if (this.P.cy > 0) {
        if (this.P.crouch) {
          if (!this.canStandFromCrouch()) {
            this.P.jb = 0;
          } else {
            this.P.crouch = false;
            this.P.h = 50;
          }
        }
        if (this.P.jb > 0) {
          this.dropThroughTicks = 0;
          soundEngine.sfx('jump');
          this.P.vy = -12.6;
          this.P.cy = 0;
          this.P.jb = 0;
          this.sp(this.P.x + 12, this.P.y, 8, '#e8c88c', 3, 18, 0.1);
        }
      } else if (this.P.wall && !this.P.g && this.P.ab.wj) {
        soundEngine.sfx('jump');
        this.P.vx = -this.P.wall * 6.5;
        this.P.vy = -11.6;
        this.P.lock = 9;
        this.P.f = -this.P.wall;
        this.P.jb = 0;
        this.P.dj = 1;
        this.P.ad = 1;
        this.sp(this.P.x + 12 + this.P.wall * 12, this.P.y - 30, 10, '#ffe9a8', 4, 16, 0.1, 1);
      } else if (this.P.dj && this.P.ab.dj) {
        soundEngine.sfx('dj');
        this.P.vy = -11;
        this.P.dj = 0;
        this.P.jb = 0;
        this.sp(this.P.x + 12, this.P.y, 10, '#bfe0ff', 4, 18, 0, 1);
        if (mv) {
          this.P.fl = 24;
          this.P.fd = mv;
          this.P.vx = mv * 6.4;
          this.P.vy = -11.5;
          this.P.f = mv;
          this.E.forEach((e) => (e.fh = 0));
          this.sp(this.P.x + 12, this.P.y - 26, 16, '#ffe9a8', 5, 20, 0, 1);
        }
      }
    }
    if (!this.P.clingKind && !this.keys.jump && this.P.vy < -4) this.P.vy *= 0.6;

    // Heavy Guard-Breaking Strike (hold Attack >= 12 ticks, or Down + Attack)
    if (!this.P.clingKind && this.keys.atk && this.P.at <= 0 && this.P.dash <= 0) {
      this.P.heavyCharge = (this.P.heavyCharge ?? 0) + 1;
    } else if (!this.keys.atk || this.P.clingKind) {
      this.P.heavyCharge = 0;
    }
    const triggerHeavy =
      !this.P.clingKind &&
      this.P.at <= 0 &&
      this.P.dash <= 0 &&
      ((this.P.heavyCharge ?? 0) === 12 || (Boolean(this.pr.atk) && Boolean(this.keys.down)));

    if (triggerHeavy) {
      soundEngine.sfx(this.P.wp === 1 ? 'mace_swing' : 'sword_heavy');
      this.P.heavyCharge = 0;
      this.P.heavyStrike = 1;
      this.P.combo = 3;
      const wTierSpd = getEffectiveWeaponConfig(this.META.weaponTier, this.META.equippedSwordStyle).powerTier.attackSpeedBonus;
      const mTierSpd = getMaceTierByLevel(this.META.maceTier).attackSpeedBonus;
      const spdMult = (this.P.wp === 1 ? sb.maceSpeedMult : sb.swordSpeedMult) * (1 + (this.P.wp === 1 ? mTierSpd : wTierSpd) / 100);
      this.P.al = this.P.at = Math.max(12, Math.round(26 / spdMult));
      this.P.chain = this.P.al + 16;
      this.E.forEach((e) => (e.hit = 0));
      if (this.P.g) this.P.vx = this.P.f * 6.5;
      this.sp(this.P.x + 12 + this.P.f * 16, this.P.y - 34, 10, '#ffe27a', 5, 16, 0, 1);
      const lang = this.Q.lang ?? getLanguage();
      this.Fx.push({
        x: this.P.x + 12,
        y: this.P.y - 68,
        s: lang === 'en' ? 'Heavy Guard-Break Strike!' : 'ضربه سنگین شکننده!',
        l: 34,
        col: '#ffe27a',
      });
    } else if (!this.P.clingKind && this.pr.atk && this.P.at <= 0 && this.P.dash <= 0) {
      soundEngine.sfx(this.P.wp === 1 ? 'mace_swing' : 'sword_swing');
      this.P.heavyStrike = 0;
      const g = this.P.wp === 1;
      this.P.combo = this.P.chain > 0 ? (this.P.combo % (g ? 2 : 3)) + 1 : 1;
      const baseAl = g ? (this.P.combo === 2 ? 36 : 28) : this.P.combo === 3 ? 22 : 15;
      const wTierSpd = getEffectiveWeaponConfig(this.META.weaponTier, this.META.equippedSwordStyle).powerTier.attackSpeedBonus;
      const mTierSpd = getMaceTierByLevel(this.META.maceTier).attackSpeedBonus;
      const spdMult = (g ? sb.maceSpeedMult : sb.swordSpeedMult) * (1 + (g ? mTierSpd : wTierSpd) / 100);
      this.P.al = this.P.at = Math.max(8, Math.round(baseAl / spdMult));
      this.P.chain = this.P.al + 14;
      this.E.forEach((e) => (e.hit = 0));
      if (this.P.g) this.P.vx = this.P.f * (g ? 4 : this.P.combo === 3 ? 8 : 5);
    }
    if (this.P.at > 0) {
      this.P.at--;
      if (this.P.at === 0) this.P.heavyStrike = 0;
    }

    if (this.P.fl > 0) {
      for (const e of this.E) {
        if (!e.dead && !e.fh && Math.abs(e.x + 14 - (this.P.x + 12)) < 46 && Math.abs(e.y - 30 - (this.P.y - 26)) < 64) {
          e.fh = 1;
          this.hitE(e, 1, this.P.fd, 6, true);
          this.hs = 2;
        }
      }
    }

    if (this.bowAiming) {
      if (this.keys.aimUp) {
        this.bowUsingCursor = false;
        this.bowPitchOffset = Math.max(-1.25, this.bowPitchOffset - 0.045);
      }
      if (this.keys.down) {
        this.bowUsingCursor = false;
        this.bowPitchOffset = Math.min(0.95, this.bowPitchOffset + 0.045);
      }
      this.updateBowAimGeometry();
    }

    if (!this.P.clingKind && this.pr.bow) {
      this.beginBowAim(false);
    }

    if (this.bowPendingRelease) {
      this.bowPendingRelease = false;
      this.bowAiming = false;
      if (this.P.ab.bow && this.P.bcd <= 0 && this.P.ar > 0 && this.P.dash <= 0 && this.P.at <= 0) {
        this.updateBowAimGeometry();
        const angle = this.bowAimAngle;
        this.bowLastShotAngle = angle;
        soundEngine.sfx('bow');
        const bowCfgNow = getBowTierByLevel(this.META.bowTier);
        const spd = 15 + bowCfgNow.speedBonus + sb.bowSpeedBonus;
        this.P.ar--;
        this.P.bcd = Math.max(9, Math.round((22 - bowCfgNow.level * 2) * sb.bowCooldownMult));
        this.P.sh = 12;
        const angles = sb.bowTwinShot ? [angle - 0.055, angle + 0.055] : [angle];
        const crouchTNow = this.P.crouchT ?? (this.P.crouch ? 1 : 0);
        for (const aAng of angles) {
          // the arrow leaves from the nocked arrow, in the middle of the bow
          const shotOrg = puppetReady()
            ? heroBowOrigin(this.P.x, this.P.y, this.P.f, crouchTNow)
            : { x: this.P.x + 12, y: this.P.y - 43 + crouchTNow * 15 };
          const shotDist = puppetReady() ? HERO_ARROW_TIP_DIST : 14;
          const ox = shotOrg.x + Math.cos(aAng) * shotDist;
          const oy = shotOrg.y + Math.sin(aAng) * shotDist;
          this.AR.push({
            x: ox,
            y: oy,
            vx: Math.cos(aAng) * spd,
            vy: Math.sin(aAng) * spd,
            l: 0,
            h: new Set(),
          });
          this.sp(ox, oy, 4 + bowCfgNow.level, bowCfgNow.arrowColor, 3, 10, 0, 1);
        }
      }
    }

    if (this.pr.sur && this.P.sg <= 0) {
      if (this.P.en >= 100) {
        const simPower =
          getSimurghPowerMultiplier(normalizeStageUpgrades(this.META.stageUpgrades).simurgh) + sb.simurghBonusMult;
        this.P.sg = Math.round(320 * simPower);
        this.P.en = 0;
        soundEngine.sfx('simurgh_wave');
        this.shk = 10;
        this.hs = 3;
        this.simurghWaves.push({
          x: this.P.x + 12,
          y: this.P.y - 34,
          r: 20,
          maxR: 620,
          l: 34,
          maxL: 34,
          hitSet: new Set(),
        });
        this.spawnShockwave(this.P.x + 12, this.P.y - 30, 260, '#ffd27a', 36, 6);
        const lang = this.Q.lang ?? getLanguage();
        this.spawnStoryBeam(
          this.P.x + 12,
          '#ffd27a',
          75,
          44,
          lang === 'en' ? '✦ Simurgh Surge!' : '✦ فرّ سیمرغ!'
        );
        this.sp(this.P.x + 12, this.P.y - 30, 44, '#ffd27a', 10, 32, -0.02, 1);
        this.damageReactiveProps(this.P.x + 12, this.P.y - 40, 220, 220, 4, 'fire');
        this.damageBreakableWalls(this.P.x + 12, this.P.y - 40, 220, 220, 4, 'boom', 'fire');
        this.damageCollapsibleColumns(this.P.x + 12, this.P.y - 40, 220, 220, 3);
        this.emitHud();
      } else {
        const lang = this.Q.lang ?? getLanguage();
        this.Fx.push({
          x: this.P.x + 12,
          y: this.P.y - 72,
          s:
            lang === 'en'
              ? `Simurgh Surge not charged (${Math.floor(this.P.en)}%)`
              : `فرّ سیمرغ کامل نشده (${Math.floor(this.P.en)}٪)`,
          l: 42,
          col: '#ffd27a',
        });
      }
    }

    // Update Simurgh Golden Fire Waves (screen-clearing wave damage)
    for (const sw of this.simurghWaves) {
      sw.r += (sw.maxR - sw.r) * 0.22;
      sw.l--;
      const simPower =
        getSimurghPowerMultiplier(normalizeStageUpgrades(this.META.stageUpgrades).simurgh) + sb.simurghBonusMult;
      const waveDmg = Math.max(4, Math.round(5 * simPower));
      for (const e of this.E) {
        if (!e.dead && !sw.hitSet.has(e)) {
          const dist = Math.hypot(e.x + 14 - sw.x, e.y - 40 - sw.y);
          if (dist <= sw.r + 45) {
            sw.hitSet.add(e);
            this.hitE(e, waveDmg, Math.sign(e.x + 14 - sw.x) || this.P.f, 10, false);
            this.sp(e.x + 14, e.y - 40, 14, '#ffe27a', 7, 22, -0.04, 1);
          }
        }
      }
      for (const a of this.EA) {
        if (!a.reflected && Math.hypot(a.x - sw.x, a.y - sw.y) <= sw.r + 30) {
          a.l = 999;
          this.sp(a.x, a.y, 6, '#ffe27a', 4, 12, 0, 1);
        }
      }
    }
    this.simurghWaves = this.simurghWaves.filter((sw) => sw.l > 0);

    if (!this.P.clingKind && this.pr.par && this.P.pcd <= 0 && this.P.at <= 0 && this.P.dash <= 0) {
      const baseParryWin = this.isAdv() ? 17 : 24;
      const baseParryCd = this.isAdv() ? 30 : 25;
      this.P.par = baseParryWin + sb.parryWindowBonus;
      this.P.pcd = Math.max(14, baseParryCd - sb.parryCdReduction);
    }
    if (this.P.par > 0) this.P.par--;

    // Traversal Grab Check (ladders, horizontal/vertical pipes, swinging ropes)
    if (!this.P.clingKind && (this.P.clingCd ?? 0) <= 0 && this.P.dash <= 0 && this.P.at <= 0) {
      const pcx = this.P.x + this.P.w * 0.5;
      const climbIntentUp = Boolean(this.keys.up || (!this.P.g && this.keys.jump));
      const climbIntentDown = Boolean(this.keys.down);

      // 1. Ladders
      for (let i = 0; i < this.ladders.length; i++) {
        const ld = this.ladders[i];
        const hw = (ld.w ?? 32) * 0.65;
        const inShaft = this.P.y >= ld.y + 8 && this.P.y - this.P.h <= ld.y + ld.h;
        const atTopStand = Math.abs(this.P.y - ld.y) <= 14 && climbIntentDown;
        if (Math.abs(pcx - ld.x) <= hw + (atTopStand ? 10 : 0)) {
          if ((inShaft && (climbIntentUp || (!this.P.g && climbIntentDown))) || atTopStand) {
            this.P.clingKind = 'ladder';
            this.P.clingIdx = i;
            this.P.crouch = false;
            this.P.h = 50;
            this.P.vx = 0;
            this.P.vy = 0;
            this.P.g = false;
            this.P.dj = 1;
            this.P.ad = 1;
            this.bowAiming = false;
            this.bowPendingRelease = false;
            if (atTopStand) {
              this.P.x = ld.x - this.P.w * 0.5;
              this.P.y = ld.y + 14;
            }
            break;
          }
        }
      }

      // 2. Pipes (vertical poles & overhead horizontal pipes)
      if (!this.P.clingKind) {
        for (let i = 0; i < this.pipes.length; i++) {
          const p = this.pipes[i];
          if (p.kind === 'v') {
            const inPole = this.P.y >= p.y + 8 && this.P.y - this.P.h <= p.y + p.len;
            const atPoleTop = Math.abs(this.P.y - p.y) <= 14 && climbIntentDown;
            if (Math.abs(pcx - p.x) <= 22 + (atPoleTop ? 8 : 0)) {
              if ((inPole && (climbIntentUp || (!this.P.g && climbIntentDown))) || atPoleTop) {
                this.P.clingKind = 'pipe_v';
                this.P.clingIdx = i;
                this.P.crouch = false;
                this.P.h = 50;
                this.P.vx = 0;
                this.P.vy = 0;
                this.P.g = false;
                this.P.dj = 1;
                this.P.ad = 1;
                this.bowAiming = false;
                this.bowPendingRelease = false;
                if (atPoleTop) {
                  this.P.x = p.x - this.P.w * 0.5;
                  this.P.y = p.y + 14;
                }
                break;
              }
            }
          } else if (
            !this.P.g &&
            !this.keys.drop &&
            !this.keys.down &&
            pcx >= p.x - 8 &&
            pcx <= p.x + p.len + 8 &&
            Math.abs(this.P.y - 50 - p.y) <= 20 &&
            this.P.vy >= -8
          ) {
            this.P.clingKind = 'pipe_h';
            this.P.clingIdx = i;
            this.P.crouch = false;
            this.P.h = 50;
            this.P.y = p.y + 52;
            this.P.vy = 0;
            this.P.dj = 1;
            this.P.ad = 1;
            this.bowAiming = false;
            this.bowPendingRelease = false;
            break;
          }
        }
      }

      // 3. Swinging Ropes
      if (!this.P.clingKind && (!this.P.g || this.keys.up || this.pr.up) && !this.keys.drop) {
        const grabY = this.P.y - 40;
        for (let i = 0; i < this.ropes.length; i++) {
          const r = this.ropes[i];
          const dx = Math.sin(r.ang) * r.len;
          const dy = Math.cos(r.ang) * r.len;
          const len2 = dx * dx + dy * dy;
          if (len2 < 100) continue;
          const projT = ((pcx - r.x) * dx + (grabY - r.y) * dy) / len2;
          if (projT >= 0.16 && projT <= 1.05) {
            const closestX = r.x + dx * projT;
            const closestY = r.y + dy * projT;
            if (Math.hypot(pcx - closestX, grabY - closestY) <= 28) {
              const clingT = Math.max(0.24, Math.min(0.95, projT));
              this.P.clingKind = 'rope';
              this.P.clingIdx = i;
              this.P.clingT = clingT;
              this.P.crouch = false;
              this.P.h = 50;
              r.angVel = Math.max(-0.075, Math.min(0.075, r.angVel * 0.55 + this.P.vx / Math.max(65, r.len)));
              this.P.clingAng = r.ang;
              this.P.clingAngVel = r.angVel;
              this.P.x = r.x + Math.sin(r.ang) * (r.len * clingT) - this.P.w * 0.5;
              this.P.y = r.y + Math.cos(r.ang) * (r.len * clingT) + 52;
              this.P.g = false;
              this.P.dj = 1;
              this.P.ad = 1;
              this.bowAiming = false;
              this.bowPendingRelease = false;
              soundEngine.sfx('step_stone');
              break;
            }
          }
        }
      }
    }

    let handledClingPhysics = false;
    if (this.P.clingKind) {
      const idx = this.P.clingIdx ?? -1;
      const findTopExitLedge = (topY: number, cx: number) => {
        for (const s of this.S) {
          if (s.length !== 4) continue;
          if (Math.abs(s[1] - topY) <= 16 && cx >= s[0] - 42 && cx <= s[0] + s[2] + 42) {
            return s;
          }
        }
        return null;
      };

      if (this.P.clingKind === 'ladder') {
        const ld = this.ladders[idx];
        if (!ld) {
          this.P.clingKind = null;
          this.P.clingIdx = -1;
        } else {
          handledClingPhysics = true;
          const climbUp = Boolean(this.keys.up);
          const climbDown = Boolean(this.keys.down || this.keys.drop);
          const vyClimb = climbUp ? -3.4 : climbDown ? 3.6 : 0;
          this.P.x += (ld.x - 12 - this.P.x) * 0.32 + mv * 1.8;
          this.P.y += vyClimb;
          this.P.vx = 0;
          this.P.vy = vyClimb;
          this.P.g = false;
          this.P.dj = 1;
          this.P.ad = 1;
          if (mv) this.P.f = mv;
          const pcx = this.P.x + this.P.w * 0.5;
          if (this.P.y <= ld.y + 4 && climbUp) {
            const topLedge = findTopExitLedge(ld.y, pcx);
            if (topLedge && pcx >= topLedge[0] + 2 && pcx <= topLedge[0] + topLedge[2] - 2) {
              this.P.y = topLedge[1];
              this.P.vy = 0;
              this.P.g = true;
              this.P.clingKind = null;
              this.P.clingIdx = -1;
              this.P.clingCd = 16;
            } else if (topLedge) {
              const ledgeSide = pcx < topLedge[0] ? 1 : -1;
              if (mv === 0 || mv === ledgeSide) {
                this.P.x = ledgeSide > 0 ? topLedge[0] + 2 : topLedge[0] + topLedge[2] - this.P.w - 2;
                this.P.y = topLedge[1];
                this.P.vy = 0;
                this.P.g = true;
                this.P.clingKind = null;
                this.P.clingIdx = -1;
                this.P.clingCd = 16;
              } else {
                this.P.y = ld.y + 4;
                this.P.vy = 0;
              }
            } else {
              this.P.y = ld.y + 4;
              this.P.vy = 0;
            }
          } else if (this.P.y >= ld.y + ld.h && climbDown) {
            this.P.y = ld.y + ld.h;
            this.P.vy = 0;
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 16;
          } else if (this.pr.space || (this.pr.jump && !this.keys.up)) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 18;
            this.P.vx = (mv || this.P.f) * 5.6;
            this.P.vy = -10.8;
            if (mv) this.P.f = mv;
            this.P.jb = 0;
            soundEngine.sfx('jump');
          } else if (mv !== 0 && !climbUp && !climbDown && Math.abs(this.P.x + 12 - ld.x) > (ld.w ?? 32) * 0.65) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 14;
          }
        }
      } else if (this.P.clingKind === 'pipe_v') {
        const p = this.pipes[idx];
        if (!p || p.kind !== 'v') {
          this.P.clingKind = null;
          this.P.clingIdx = -1;
        } else {
          handledClingPhysics = true;
          const climbUp = Boolean(this.keys.up);
          const climbDown = Boolean(this.keys.down || this.keys.drop);
          const vyClimb = climbUp ? -3.4 : climbDown ? 3.8 : 0;
          this.P.x += (p.x - 12 - this.P.x) * 0.32 + mv * 1.8;
          this.P.y += vyClimb;
          this.P.vx = 0;
          this.P.vy = vyClimb;
          this.P.g = false;
          this.P.dj = 1;
          this.P.ad = 1;
          if (mv) this.P.f = mv;
          const pcx = this.P.x + this.P.w * 0.5;
          if (this.P.y <= p.y + 4 && climbUp) {
            const topLedge = findTopExitLedge(p.y, pcx);
            if (topLedge && pcx >= topLedge[0] + 2 && pcx <= topLedge[0] + topLedge[2] - 2) {
              this.P.y = topLedge[1];
              this.P.vy = 0;
              this.P.g = true;
              this.P.clingKind = null;
              this.P.clingIdx = -1;
              this.P.clingCd = 16;
            } else if (topLedge) {
              const ledgeSide = pcx < topLedge[0] ? 1 : -1;
              if (mv === 0 || mv === ledgeSide) {
                this.P.x = ledgeSide > 0 ? topLedge[0] + 2 : topLedge[0] + topLedge[2] - this.P.w - 2;
                this.P.y = topLedge[1];
                this.P.vy = 0;
                this.P.g = true;
                this.P.clingKind = null;
                this.P.clingIdx = -1;
                this.P.clingCd = 16;
              } else {
                this.P.y = p.y + 4;
                this.P.vy = 0;
              }
            } else {
              this.P.y = p.y + 4;
              this.P.vy = 0;
            }
          } else if (this.P.y >= p.y + p.len && climbDown) {
            const hasFloorBelow = this.S.some(
              (s) => s.length === 4 && pcx >= s[0] - 8 && pcx <= s[0] + s[2] + 8 && Math.abs(s[1] - (p.y + p.len)) <= 16
            );
            this.P.y = p.y + p.len;
            this.P.vy = 0;
            if (hasFloorBelow || this.pr.drop || this.pr.down) {
              this.P.clingKind = null;
              this.P.clingIdx = -1;
              this.P.clingCd = 16;
            }
          } else if (this.pr.space || (this.pr.jump && !this.keys.up)) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 18;
            this.P.vx = (mv || this.P.f) * 5.8;
            this.P.vy = -11.0;
            if (mv) this.P.f = mv;
            this.P.jb = 0;
            soundEngine.sfx('jump');
          } else if (mv !== 0 && !climbUp && !climbDown && Math.abs(this.P.x + 12 - p.x) > 20) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 14;
          }
        }
      } else if (this.P.clingKind === 'pipe_h') {
        const p = this.pipes[idx];
        if (!p || p.kind !== 'h') {
          this.P.clingKind = null;
          this.P.clingIdx = -1;
        } else {
          handledClingPhysics = true;
          this.P.y = p.y + 52;
          this.P.vx = mv * 4.0;
          this.P.vy = 0;
          this.P.x += this.P.vx;
          if (mv) this.P.f = mv;
          this.P.g = false;
          this.P.dj = 1;
          this.P.ad = 1;
          if (this.P.x + 12 < p.x - 8 || this.P.x + 12 > p.x + p.len + 8) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 14;
          } else if (this.pr.drop || this.pr.down) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 18;
            this.P.vy = 2;
          } else if (this.pr.jump) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 18;
            this.P.vy = -11.4;
            this.P.vx = mv * 5.6;
            this.P.jb = 0;
            soundEngine.sfx('jump');
          }
        }
      } else if (this.P.clingKind === 'rope') {
        const r = this.ropes[idx];
        if (!r) {
          this.P.clingKind = null;
          this.P.clingIdx = -1;
        } else {
          handledClingPhysics = true;
          const climbTDelta = this.keys.up ? -0.018 : this.keys.down ? 0.018 : 0;
          const clingT = Math.max(0.24, Math.min(0.95, (this.P.clingT ?? 0.72) + climbTDelta));
          this.P.clingT = clingT;
          r.angVel = Math.max(-0.082, Math.min(0.082, r.angVel * 0.993 - 0.0046 * Math.sin(r.ang) + mv * 0.004));
          r.ang = Math.max(-0.96, Math.min(0.96, r.ang + r.angVel));
          this.P.clingAng = r.ang;
          this.P.clingAngVel = r.angVel;
          if (mv) this.P.f = mv;
          const gripX = r.x + Math.sin(r.ang) * (r.len * clingT);
          const gripY = r.y + Math.cos(r.ang) * (r.len * clingT);
          this.P.x = gripX - this.P.w * 0.5;
          this.P.y = gripY + 52;
          this.P.vx = Math.cos(r.ang) * r.angVel * r.len * clingT;
          this.P.vy = -Math.sin(r.ang) * r.angVel * r.len * clingT;
          this.P.g = false;
          this.P.dj = 1;
          this.P.ad = 1;
          if (this.pr.drop || (clingT >= 0.94 && this.pr.down)) {
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 18;
            this.P.vy = Math.max(1.8, this.P.vy);
          } else if (this.pr.jump) {
            const tangVx = this.P.vx * 1.6 + mv * 5.0;
            this.P.vx = Math.max(-9.5, Math.min(9.5, Math.abs(tangVx) > 1.2 ? tangVx : (mv || this.P.f) * 6.2));
            this.P.vy = -11.6;
            this.P.f = mv || (this.P.vx >= 0 ? 1 : -1);
            this.P.clingKind = null;
            this.P.clingIdx = -1;
            this.P.clingCd = 20;
            this.P.jb = 0;
            soundEngine.sfx('jump');
            this.sp(this.P.x + 12, this.P.y - 20, 8, '#ffe9a8', 3.5, 16, 0.05, 1);
          }
        }
      }
    }

    if (!handledClingPhysics && this.P.dash > 0) {
      this.P.dash--;
      this.P.vx = this.P.f * 11.4;
      this.P.vy = 0;
      this.inv = Math.max(this.inv, 2);
      if (this.tick % 2 === 0) this.gh.push({ x: this.P.x, y: this.P.y, a: 0.5 });
      if (this.P.dash === 11) {
        this.weather.applyImpulse(this.P.x + 12, this.P.y - 28, this.cam, 120, 2.2, this.P.f);
      }
      // Dash-through bypasses Shielded Guardian ('k') guard + df_dash Stun Shock
      for (const e of this.E) {
        if (
          !e.dead &&
          !e.big &&
          Math.abs(e.x + 14 - (this.P.x + 12)) < 42 &&
          Math.abs(e.y - this.P.y) < 68
        ) {
          if (e.ty === 'k' && !(e.shBypass && e.shBypass > 0)) {
            e.shBypass = 95;
            e.st = 4;
            e.t = 0;
            soundEngine.sfx('dash');
            this.sp(e.x + 14, e.y - 44, 14, '#7fe8ff', 6, 18, 0, 1);
            const lang = this.Q.lang ?? getLanguage();
            this.Fx.push({
              x: e.x + 14,
              y: e.y - 94,
              s: lang === 'en' ? 'Shield Bypassed!' : 'گذر از سپر!',
              l: 38,
              col: '#7fe8ff',
            });
          } else if (sb.dashStunShock && !e.fh) {
            e.fh = 1;
            e.st = 4;
            e.t = 0;
            this.P.en = Math.min(100, this.P.en + 4);
            this.sp(e.x + 14, e.y - 38, 10, '#9ef5c8', 5, 16, 0, 1);
          }
        }
      }
      this.checkPerfectDash();
    } else if (!handledClingPhysics) {
      if (mv && this.P.at <= 0) this.P.f = mv;
      const biomeTh = LEVELS[this.LV]?.th ?? 0;
      if (this.P.lock > 0) this.P.lock--;
      else if (biomeTh === 1 && this.P.g && !mv) {
        // Alborz snow/ice terrain has slippery ice momentum
        this.P.vx *= 0.965;
      } else {
        const aimSlow = this.bowAiming ? 0.45 : 1;
        const crouchSlow = this.P.crouch ? 0.52 : 1;
        this.P.vx += (mv * 5.2 * aimSlow * crouchSlow * (this.P.at > 0 && this.P.g ? 0.4 : 1) - this.P.vx) * (this.P.g ? (biomeTh === 1 ? 0.16 : 0.38) : 0.22);
      }
      // Smoothly blend crouch animation & ensure hitbox height tracks crouch state
      const targetCrouch = this.P.crouch ? 1 : 0;
      const curCrouchT = this.P.crouchT ?? 0;
      this.P.crouchT = Math.abs(targetCrouch - curCrouchT) < 0.04 ? targetCrouch : curCrouchT + (targetCrouch - curCrouchT) * 0.34;
      this.P.h = this.P.crouch ? 28 : 50;
      if (this.trialEvent.kind === 'lut_sandstorm' && this.trialEvent.phase === 'active') {
        this.P.vx += this.trialEvent.windDir * (this.P.g ? 0.28 : 0.2);
      }
      const grav = this.trialEvent.kind === 'ecbatana_eclipse' && this.trialEvent.phase === 'active' ? 0.39 : 0.6;
      this.P.vy = Math.min(15, this.P.vy + grav);
      if (!this.P.g && this.P.wall && this.P.ab.wj && this.P.vy > 0 && mv === this.P.wall) {
        this.P.vy = Math.min(this.P.vy, 2.2);
        this.P.f = this.P.wall;
        if (this.tick % 4 === 0) this.sp(this.P.x + 12 + this.P.wall * 12, this.P.y - 20, 1, '#ffe9a8', 1, 14, 0.05, 1);
      }
    }

    // Dash/Flip reactive background prop & bridge column check
    if (this.P.dash > 0 || this.P.fl > 0) {
      if (this.P.dash === 10 || this.P.fl === 18) {
        this.damageReactiveProps(this.P.x + 12, this.P.y - 26, 36, 40, 1, 'stone');
        this.damageBreakableWalls(this.P.x + 12, this.P.y - 26, 36, 42, 1, this.P.dash > 0 ? 'dash' : 'melee', 'stone');
        this.damageCollapsibleColumns(this.P.x + 12, this.P.y - 26, 42, 48, 1);
      }
    }

    const wg = this.P.g;
    const lv = this.P.vy;
    // Capture clean Last Valid Position at frame start before moving-platform/velocity updates
    if (
      !this.isAABBEmbedded(this.P.x, this.P.y, this.P.w, this.P.h) &&
      !this.hasInternalWallIntrusion(this.P.x, this.P.y, this.P.w, this.P.h)
    ) {
      this.prevValidPos = { x: this.P.x, y: this.P.y, lv: this.LV };
    }
    this.updateMovingPlatformsAndCarry();
    if (!handledClingPhysics) {
      this.mvx();
      this.mvy();
      this.resolveEmbeddedAndStuck();
      this.P.g = this.hasPlayerGroundSupport();
    } else {
      this.resolveEmbeddedAndStuck();
    }
    // Semi-solid height-filter pass-through detection (upward jump phasing or multi-floor Ctrl drop)
    const phaseSlabY = this.isOverlappingSemiSolid(this.P.x + 2, this.P.y, this.P.w - 4, this.P.h);
    if (phaseSlabY !== null && this.P.vy < -0.6 && !this.P.g) {
      if (this.passThroughKind !== 'down' || this.passThroughTicks <= 0) {
        this.passThroughTicks = Math.max(this.passThroughTicks, 12);
        this.passThroughKind = 'up';
      }
    } else if (phaseSlabY !== null && this.keys.drop && !this.P.g && this.P.vy > 0.5) {
      this.passThroughTicks = Math.max(this.passThroughTicks, 12);
      this.passThroughKind = 'down';
    }
    if (this.passThroughTicks > 0) {
      this.passThroughTicks--;
      if (this.tick % 2 === 0 && this.Pt.length < this.getMaxParticleBudget()) {
        this.pushParticle(
          this.P.x + 6 + Math.random() * 12,
          this.P.y - 8 - Math.random() * 32,
          (Math.random() - 0.5) * 0.7,
          this.passThroughKind === 'down' ? -0.9 - Math.random() * 0.7 : 0.7 + Math.random() * 0.7,
          14,
          14,
          this.passThroughKind === 'down' ? '#8ef0ff' : '#ffe49e',
          -0.02,
          1,
          1.8
        );
      }
    }
    // Smooth step-down on descending staircases
    if (wg && lv >= 0 && !this.P.g && this.dropThroughTicks <= 0 && !this.keys.drop) {
      const gBelow = getGroundYAt(this.S, this.P.x + this.P.w * 0.5);
      if (gBelow > this.P.y && gBelow - this.P.y <= 22 && this.box(this.P.x + 2, gBelow, this.P.w - 4, 2)) {
        this.P.y = gBelow;
        this.P.vy = 0;
        this.P.g = true;
      }
    }
    this.P.wall = this.boxSolidOnly(this.P.x - 2, this.P.y - this.P.h + 6, 2, this.P.h - 12)
      ? -1
      : this.boxSolidOnly(this.P.x + this.P.w, this.P.y - this.P.h + 6, 2, this.P.h - 12)
        ? 1
        : 0;
    if (this.P.g) {
      this.P.cy = this.getCoyoteForSupport();
      this.P.dj = 1;
      this.P.ad = 1;
      if (!wg && lv > 5) {
        this.sp(this.P.x + 12, this.P.y, 10, '#e8c88c', 3, 18, 0.1);
        this.shk = Math.max(this.shk, 2);
      }
    } else {
      this.P.cy = Math.max(0, this.P.cy - 1);
    }

    if (Math.abs(this.P.vx) > 2.4 && this.P.g && this.tick % 14 === 0 && this.P.dash <= 0) {
      const th = LEVELS[this.LV]?.th ?? 0;
      const stepSound = th === 1 ? 'step_ice' : th === 2 ? 'step_sand' : 'step_stone';
      soundEngine.sfx(stepSound);
    }
    if (Math.abs(this.P.vx) > 4 && this.P.g && this.tick % 5 === 0) {
      this.sp(this.P.x + 12, this.P.y, 2, '#e8c88c', 1.5, 14, 0.05);
    }
    this.tr.unshift({ x: this.P.x + 12, y: this.P.y - 46 });
    if (this.tr.length > 11) this.tr.pop();

    // Melee Hitbox (scaled by weapon/mace upgrade tier + Skill Tree reach/damage + breakable heavy walls)
    const wCfg = getEffectiveWeaponConfig(this.META.weaponTier, this.META.equippedSwordStyle);
    const maceCfg = getMaceTierByLevel(this.META.maceTier);
    const activeReach = this.P.wp === 1 ? maceCfg.reachBonus : wCfg.reachBonus + sb.swordReachBonus;
    const activeSparkCol = this.P.wp === 1 ? maceCfg.headColor : wCfg.visualTier.edgeColor;
    if (this.P.at > 3 && this.P.at < this.P.al - 4) {
      const cx = this.P.x + 12 + this.P.f * (34 + activeReach);
      const reachPad = (this.P.wp === 1 ? 14 : 0) + activeReach;
      for (const e of this.E) {
        if (
          !e.dead &&
          !e.hit &&
          Math.abs(e.x + 14 - cx) < (e.big ? 90 : 44) + reachPad &&
          Math.abs(e.y + (e.ty2 || 0) - this.P.y) < (e.big ? 150 : 62)
        ) {
          e.hit = 1;
          this.hitE(
            e,
            this.P.wp === 1 ? (this.P.combo === 2 ? 4 : 3) : this.P.combo === 3 ? 2 : 1,
            this.P.f,
            this.P.wp === 1 ? 16 : this.P.combo === 3 ? 12 : 6,
            true
          );
          this.hs = this.P.wp === 1 || this.P.heavyStrike ? 3 : 2;
          const hitShake = this.P.wp === 1 ? 8.2 : this.P.combo === 3 ? 7.0 : this.P.sg > 0 ? 6.2 : 1.6;
          this.triggerShake(hitShake, this.P.f, this.P.wp === 1 ? 0.3 : 0);
          this.sp(e.x + 14, e.y - 40, 12, activeSparkCol, 7, 16, 0.1, 1);
        }
      }
      // Check breakable walls & reactive background architecture on strike
      if (this.P.at === Math.max(4, this.P.al - 5)) {
        if (this.P.wp === 1 && sb.maceShockwave) {
          this.spawnShockwave(cx, this.P.y - 24, 125, '#ffb84d', 24, 4);
          for (const e of this.E) {
            if (!e.dead && !e.hit && Math.abs(e.x + 14 - cx) < 115 && Math.abs(e.y - this.P.y) < 80) {
              e.hit = 1;
              this.hitE(e, 1, Math.sign(e.x + 14 - cx) || this.P.f, 8, true);
            }
          }
        }
        if (this.P.wp === 1 && sb.maceIgniteEnergy && (this.P.combo === 2 || this.P.heavyStrike)) {
          this.spawnShockwave(cx, this.P.y - 24, 140, '#ff693c', 22, 4);
          this.sp(cx, this.P.y - 24, 18, '#ff7b3c', 6.5, 22, -0.05, 1);
          this.P.en = Math.min(100, this.P.en + 5);
          for (const e of this.E) {
            if (!e.dead && Math.abs(e.x + 14 - cx) < 110 && Math.abs(e.y - this.P.y) < 82) {
              this.hitE(e, 1, this.P.f, 6, false);
            }
          }
        }
        if (this.P.wp === 1 && sb.maceQuakeWave && this.P.combo === 2) {
          this.spawnShockwave(cx + this.P.f * 46, this.P.y - 20, 195, '#ff8e3c', 32, 6);
          for (let qStep = 1; qStep <= 4; qStep++) {
            this.sp(cx + this.P.f * (qStep * 42), this.P.y - 8, 7, '#ffae52', 5, 22, 0.08, 1);
          }
          for (const e of this.E) {
            const rel = (e.x + 14 - (this.P.x + 12)) * this.P.f;
            if (!e.dead && rel >= -20 && rel <= 215 && Math.abs(e.y - this.P.y) < 90) {
              this.hitE(e, 2, this.P.f, 12, true);
            }
          }
          this.triggerShake(9.5, this.P.f, 0.35);
        }
        if (this.P.wp === 0 && sb.swordWaveSlash && (this.P.combo === 3 || this.P.heavyStrike)) {
          // Crescent Golden Energy Wave projecting ahead on finisher or heavy slash!
          const wvX = cx + this.P.f * 55;
          this.spawnShockwave(wvX, this.P.y - 30, 155, '#ffd466', 20, 4);
          for (let stepW = 1; stepW <= 4; stepW++) {
            this.sp(cx + this.P.f * (stepW * 38), this.P.y - 32, 5, '#ffe88a', 4, 16, 0, 1);
          }
          for (const e of this.E) {
            const rel = (e.x + 14 - (this.P.x + 12)) * this.P.f;
            if (!e.dead && !e.hit && rel >= 18 && rel <= 190 && Math.abs(e.y - this.P.y) < 76) {
              e.hit = 1;
              this.hitE(e, 2, this.P.f, 8, true);
            }
          }
        }
        this.weather.applyImpulse(cx, this.P.y - 34, this.cam, 125 + activeReach, 2.1, this.P.f);
        const strikeElement: ReactiveDamageElement =
          this.P.sg > 0 || wCfg.visualTier.styleId === 'azargoshnasp'
            ? 'fire'
            : wCfg.visualTier.styleId === 'simorgh'
              ? 'frost'
              : 'stone';
        this.damageReactiveProps(
          cx,
          this.P.y - 30,
          44 + activeReach,
          64,
          this.P.wp === 1 ? 3 : this.P.combo === 3 ? 2 : 1,
          strikeElement
        );
        this.damageBreakableWalls(
          cx,
          this.P.y - 30,
          46 + activeReach,
          72,
          this.P.wp === 1 || this.P.combo === 3 ? 2 : 1,
          this.P.wp === 1 || this.P.combo === 3 ? 'heavy' : 'melee',
          strikeElement
        );
        this.damageCollapsibleColumns(
          cx,
          this.P.y - 30,
          46 + activeReach,
          74,
          this.P.wp === 1 ? 2 : 1
        );
      }
    }

    // Enemy AI (upgraded tactical awareness + Beginner/Advanced pace scaling)
    const threatLvGlobal = this.gameMode === 'arena' ? Math.floor((this.arenaWave - 1) / 3) : this.LV;
    const diffPace = this.isAdv() ? 0.8 : 1.18;
    const diffMoveMult = this.isAdv() ? 1.14 : 0.92;
    for (const e of this.E) {
      if (e.dead) {
        e.t++;
        e.leapY = 0;
        continue;
      }
      if (e.shBypass && e.shBypass > 0) e.shBypass--;
      if (e.shieldRaise && e.shieldRaise > 0) e.shieldRaise--;
      if (e.shieldCd && e.shieldCd > 0) e.shieldCd--;
      if (e.retreatCd && e.retreatCd > 0) e.retreatCd--;
      if (e.flankCd && e.flankCd > 0) e.flankCd--;
      if (e.big) {
        this.bossAI(e);
        continue;
      }
      if (e.ty) {
        this.typeAI(e);
        continue;
      }
      const prevX = e.x;
      e.fl--;
      const dx = this.P.x + 12 - (e.x + 14);
      const ad = Math.abs(dx);
      const sd = Math.sign(dx) || 1;
      const inGuardianArena = Boolean(
        e.guardianGateId &&
          e.arenaMinX !== undefined &&
          e.arenaMaxX !== undefined &&
          this.P.x >= e.arenaMinX - 65 &&
          this.P.x <= e.arenaMaxX + 65
      );
      const aggroRange = inGuardianArena ? 460 : 250 + 80 * (e.df || 0) + (this.LV >= 1 ? 50 : 0);
      const near = ad < aggroRange && Math.abs(this.P.y - e.y) < 115;
      const minXBound = e.arenaMinX ?? e.a - 80;
      const maxXBound = e.arenaMaxX !== undefined ? e.arenaMaxX - 24 : e.b + 80;
      e.x = Math.max(minXBound, Math.min(maxXBound, e.x + e.kb));
      e.kb *= this.trialEvent.kind === 'alborz_blizzard' && this.trialEvent.phase === 'active' ? 0.93 : 0.8;

      if (e.st === 0) {
        e.leapY = 0;
        // Anti-air check: step back / raise guard if Arsham leaps directly overhead!
        if (near && this.P.y < e.y - 32 && ad < 90 && (e.shieldCd ?? 0) <= 0) {
          e.d = sd;
          if (this.isAdv() || threatLvGlobal >= 1) {
            e.shieldRaise = 36;
            e.shieldCd = 75;
          }
          e.retreatCd = 14;
        }
        // Reactive guard/backstep when player initiates melee swing or aims bow close
        if (
          (this.gameMode === 'arena' || this.LV >= 1 || this.isAdv()) &&
          (this.P.at > 0 || (this.bowAiming && ad < 210)) &&
          ad < (this.bowAiming ? 200 : 102) &&
          Math.abs(this.P.y - e.y) < 64 &&
          (e.shieldCd ?? 0) <= 0
        ) {
          const reactRoll = (this.isAdv() ? 0.42 : 0.22) + this.LV * 0.08;
          if (Math.random() < reactRoll) {
            e.shieldRaise = 40 + Math.min(20, this.LV * 3);
            e.shieldCd = Math.max(52, Math.round((120 - this.LV * 8) * diffPace));
            e.d = sd;
          } else {
            e.retreatCd = 16;
            e.shieldCd = 65;
          }
        }

        // Coordinated flanking: vault behind Arsham if higher Khwan, Advanced mode, or crowded on player's facing side
        const allyCrowded = this.E.some(
          (o) =>
            o !== e &&
            !o.dead &&
            !o.big &&
            Math.sign(this.P.x + 12 - (o.x + 14)) === sd &&
            Math.abs(o.x - e.x) < 72 &&
            Math.abs(this.P.x + 12 - (o.x + 14)) < ad
        );
        if (
          near &&
          (this.isAdv() || threatLvGlobal >= 2 || (threatLvGlobal >= 1 && (e.aiRole === 'flanker' || allyCrowded))) &&
          (allyCrowded || e.aiRole === 'flanker' || Math.random() < (this.isAdv() ? 0.075 : 0.045)) &&
          this.tryStartFlankVault(e, sd, ad, threatLvGlobal)
        ) {
          continue;
        }

        // Feint Dash-Lunge from mid-range to pressure passive spacing
        if (
          near &&
          (this.isAdv() || threatLvGlobal >= 2) &&
          ad >= 86 &&
          ad <= 142 &&
          e.cw <= 0 &&
          !(e.shieldRaise && e.shieldRaise > 0) &&
          Math.random() < (this.isAdv() ? 0.28 : 0.14)
        ) {
          e.d = sd;
          e.st = 1;
          e.t = Math.max(10, Math.round((26 - threatLvGlobal * 2) * diffPace));
          e.comboStep = 0;
          continue;
        }

        // Hybrid Sword + Bow tactical opener at mid-range
        if (
          near &&
          (threatLvGlobal >= 2 || this.isAdv() || (threatLvGlobal >= 1 && inGuardianArena && Math.random() < 0.45)) &&
          ad >= 145 &&
          ad <= 370 &&
          e.cw <= 0 &&
          !(e.shieldRaise && e.shieldRaise > 0)
        ) {
          e.st = 6;
          e.t = 0;
          e.d = sd;
          e.comboStep = 0;
          continue;
        }

        e.d = near ? sd : e.x < e.a ? 1 : e.x > e.b ? -1 : e.d;
        const speedMult =
          (e.shieldRaise && e.shieldRaise > 0 ? 0.35 : e.retreatCd && e.retreatCd > 0 ? -1.18 : 1) * diffMoveMult;
        e.x = Math.max(
          minXBound,
          Math.min(maxXBound, e.x + e.d * (near ? 1.45 + 0.95 * (e.df || 0) : 0.98 + 0.25 * (e.df || 0)) * speedMult)
        );
        e.cw--;
        if (near && ad < 84 && e.cw <= 0 && !(e.shieldRaise && e.shieldRaise > 0)) {
          e.st = 1;
          e.t = 0;
          e.d = sd;
          e.comboStep = 0;
        }
      } else {
        e.t++;
        if (e.st === 5) {
          const p = Math.min(1, e.t / 22);
          const ease = p * p * (3 - 2 * p);
          e.x = (e.leapStartX ?? prevX) + ((e.leapTargetX ?? prevX) - (e.leapStartX ?? prevX)) * ease;
          e.x = Math.max(minXBound, Math.min(maxXBound, e.x));
          e.leapY = -Math.sin(p * Math.PI) * 56;
          if (p >= 1) {
            e.leapY = 0;
            e.d = Math.sign(this.P.x + 12 - (e.x + 14)) || -sd;
            e.st = 1;
            e.t = Math.max(12, 22 - threatLvGlobal * 2);
            e.comboStep = 1;
            this.sp(e.x + 14, e.y - 6, 6, '#e2cfa0', 2.4, 14, 0.1, 0);
          }
          continue;
        } else if (e.st === 6) {
          e.d = sd;
          const drawTicks = Math.max(14, Math.round((26 - threatLvGlobal * 2) * diffPace));
          if (e.t === 1) {
            this.sp(e.x + 14 + e.d * 10, e.y - 42, 4, '#ffd27a', 2, 10, 0, 1);
          }
          if (e.t >= drawTicks) {
            const spd = (5.8 + 2.5 * (e.df || 0)) * (this.isAdv() ? 1.12 : 0.96);
            const tof = Math.max(8, ad / spd);
            const predY = this.P.y - 34 + this.P.vy * tof * (this.isAdv() ? 0.45 : 0.15);
            const dy = predY - (e.y - 42);
            const aimVy = Math.max(-4.5, Math.min(4.5, dy / tof));
            this.EA.push({ x: e.x + 14 + e.d * 8, y: e.y - 42, vx: e.d * spd, vy: aimVy, l: 0, kind: 'arrow' });
            soundEngine.sfx('bow');
            e.st = 0;
            e.cw = Math.max(20, Math.round((46 - threatLvGlobal * 4) * diffPace));
            e.retreatCd = ad < 125 ? 14 : 0;
          }
        } else if (e.st === 1 && e.t > Math.max(15, Math.round((44 - 20 * (e.df || 0)) * diffPace))) {
          e.st = 2;
          e.t = 0;
        } else if (e.st === 2) {
          e.x = Math.max(minXBound, Math.min(maxXBound, e.x + e.d * (4.4 + 1.6 * (e.df || 0)) * diffMoveMult));
          if (Math.abs(this.P.x + 12 - (e.x + 14)) < 46 && Math.abs(this.P.y - e.y) < 50) {
            if (this.P.par > 0) {
              e.st = 4;
              e.t = 0;
              e.comboStep = 0;
              this.hs = 12;
              this.triggerShake(7.4, -e.d, 0);
              this.recordParry();
              this.sp(this.P.x + 12 + e.d * 20, this.P.y - 34, 26, '#fff3c4', 8, 22, 0, 1);
              this.spawnShockwave(this.P.x + 12 + e.d * 16, this.P.y - 34, 95, '#fff3c4', 20, 4);
              this.farr = Math.min(100, this.farr + 25);
            } else {
              this.hurt(e.d * 8, threatLvGlobal >= 3 ? 2 : 1);
            }
          }
          if (e.t > 10) {
            if (e.st === 2 && (this.isAdv() || threatLvGlobal >= 2) && (e.comboStep ?? 0) === 0 && ad < 135) {
              e.comboStep = 1;
              if ((this.isAdv() || threatLvGlobal >= 3) && ad > 62 && Math.random() < 0.48) {
                e.retreatCd = 16;
                e.st = 6;
                e.t = 8;
              } else {
                e.st = 1;
                e.t = Math.max(11, Math.round((24 - threatLvGlobal * 2) * diffPace));
                e.d = sd;
              }
            } else {
              e.st = 3;
              e.t = 0;
              e.comboStep = 0;
            }
          }
        } else if (e.st === 3 && e.t > Math.max(10, Math.round((25 - 8 * (e.df || 0)) * diffPace))) {
          e.st = 0;
          e.cw = Math.max(18, Math.round((70 - 40 * (e.df || 0)) * diffPace));
        } else if (e.st === 4 && e.t > 85) {
          e.st = 0;
          e.cw = 18;
        }
      }
      this.syncEnemyGround(e, prevX);
    }

    // Combat-locked gates check: unlock once all defending foes inside the zone are defeated
    if (this.gameMode === 'campaign') {
      for (const e of this.E) {
        if (!e.dead && !e.big && e.y > H + 85) {
          e.dead = 1;
          e.t = 99;
          this.alive = Math.max(0, this.alive - 1);
        }
      }
      for (const cg of this.combatGates) {
        if (!cg.unlocked) {
          const rem = this.E.filter(
            (e) =>
              !e.dead &&
              !e.big &&
              e.y <= H + 85 &&
              (e.guardianGateId === cg.id ||
                (e.x >= cg.arenaMinX - 45 && e.x <= cg.arenaMaxX + 45 && Math.abs(e.y - cg.y) < 155))
          ).length;
          cg.remainingEnemies = rem;
          if (rem === 0) {
            cg.unlocked = true;
            cg.unlockAnim = 0.02;
            this.P.en = Math.min(100, this.P.en + 14);
            this.grantXp(28, cg.x, cg.y - 95);
            soundEngine.sfx('surge');
            soundEngine.sfx('boom');
            this.triggerShake(7.5, 0, 0.2);
            this.spawnShockwave(cg.x, cg.y - 68, 190, '#ffe27a', 34, 5);
            this.sp(cg.x, cg.y - 60, 36, '#ffe27a', 8, 36, -0.02, 1);
            const lang = this.Q.lang ?? getLanguage();
            this.bnT = 135;
            this.bnS = lang === 'en' ? `✦ ${cg.title} Unlocked!` : `✦ ${cg.title} گشوده شد!`;
            this.Fx.push({
              x: cg.x,
              y: cg.y - 120,
              s: lang === 'en' ? 'Combat Gate Unlocked!' : 'دروازه نبرد گشوده شد!',
              l: 90,
              col: '#ffe27a',
            });
          }
        } else if (cg.unlockAnim < 1) {
          cg.unlockAnim = Math.min(1, cg.unlockAnim + 0.04);
        }
      }
    }

    // Spikes & Pitfalls
    for (const [sx, sw] of this.spikes) {
      const sy = getGroundYAt(this.S, sx + sw * 0.5);
      if (this.P.x + 22 > sx && this.P.x + 4 < sx + sw && this.P.y > sy - 14 && this.P.y <= sy + 20) {
        this.hurt(-this.P.f * 8);
      }
    }
    this.cps.forEach((c, i) => {
      if (this.P.x > c + 60 && i > this.cp) {
        this.cp = i;
        if (i > 0) {
          const lang = this.Q.lang ?? getLanguage();
          this.award(
            `checkpoint-${this.LV}-${i}`,
            lang === 'en' ? 'Safe Hearth Reached' : 'عبور از نقطه‌ی امن'
          );
        }
      }
    });
    if (this.P.y > H + 115) {
      this.P.hp--;
      this.streakNoHitKills = 0;
      this.tookDamageThisLevel = true;
      this.tookDamageInBossFight = true;
      if (this.P.hp <= 0) this.endGame('over');
      else {
        this.P.x = this.cps[this.cp] + 40;
        this.P.y = getGroundYAt(this.S, this.P.x + this.P.w * 0.5);
        this.P.vx = 0;
        this.P.vy = 0;
        this.P.crouch = false;
        this.P.crouchT = 0;
        this.P.h = 50;
        this.inv = 90;
        this.hist = [];
        this.snapCameraToPlayer();
      }
    }

    // Pendulums & Fire jets (Campaign levels only)
    if (this.gameMode !== 'arena') {
      for (const p of LEVELS[this.LV].pe || []) {
        const pose = evalPendulumPose(p, this.tick);
        if (Math.abs(pose.ang) < 0.08 && pose.vel > 0.032 && Math.abs(pose.tx - (this.P.x + 12)) < 540 && this.tick % 6 === 0) {
          soundEngine.sfx('dash');
          this.sp(pose.tx, pose.ty + 18, 2, '#e8d7b4', 2.2, 12, 0.04, 1);
        }
        for (const m of [0.8, 1]) {
          if (
            Math.hypot(
              pose.ax + (pose.tx - pose.ax) * m - (this.P.x + 12),
              pose.ay + (pose.ty - pose.ay) * m - (this.P.y - this.P.h * 0.52)
            ) < (m > 0.9 ? 28 : 20)
          ) {
            const pushDir = Math.sign(this.P.x + 12 - pose.tx) || -this.P.f || 1;
            this.hurt(pushDir * 8);
          }
        }
      }

      for (const j of LEVELS[this.LV].fj || []) {
        const ph = (this.tick + j[2]) % j[1];
        if (ph > j[1] - 40) {
          const jy = getGroundYAt(this.S, j[0]);
          if (this.tick % 3 === 0) {
            this.sp(j[0] + (Math.random() - 0.5) * 20, jy - 30 - Math.random() * 60, 1, '#ffb347', 1.2, 50, -0.02, 1);
          }
          if (Math.abs(this.P.x + 12 - j[0]) < 20 && this.P.y > jy - 130 && this.P.y <= jy + 22) {
            this.hurt(-this.P.f * 7);
          }
        }
      }
    }

    // Wall-mounted horizontal flame vents
    for (const fw of this.wallFlames) {
      const ph = (this.tick + fw.offset) % fw.period;
      if (ph > fw.period - 44) {
        const startX = fw.x;
        const endX = fw.x + fw.dir * fw.range;
        const minX = Math.min(startX, endX);
        const maxX = Math.max(startX, endX);
        if (this.tick % 4 === 0) {
          this.sp(
            startX + fw.dir * (20 + Math.random() * (fw.range - 20)),
            fw.y + (Math.random() - 0.5) * 14,
            1,
            '#ff9a2e',
            1.4,
            24,
            0,
            1
          );
        }
        if (this.P.x + this.P.w > minX && this.P.x < maxX && this.P.y > fw.y - 16 && this.P.y - this.P.h < fw.y + 16) {
          this.hurt(fw.dir * 7);
        }
      }
    }

      for (const fr of this.flameWheels) {
        for (let k = 0; k < fr.arms; k++) {
          const ang = this.tick * fr.spd + (k * Math.PI * 2) / fr.arms;
          for (const mult of [0.55, 0.96]) {
            const fx = fr.x + Math.cos(ang) * fr.r * mult;
            const fy = fr.y + Math.sin(ang) * fr.r * mult;
            if (Math.hypot(fx - (this.P.x + 12), fy - (this.P.y - this.P.h * 0.52)) < 22) {
              this.hurt(Math.sign(this.P.x + 12 - fr.x) * 8 || -this.P.f * 7);
            }
          }
        }
      }

      // Crumbling / Collapsing platforms (shake -> fall -> respawn cleanly with zero softlocks)
      for (const cr of this.crumblingPlatforms) {
        if (cr.state === 'solid') {
          if (
            this.P.g &&
            this.P.x + this.P.w > cr.x + 2 &&
            this.P.x < cr.x + cr.w - 2 &&
            Math.abs(this.P.y - cr.y) <= 3
          ) {
            cr.state = 'shaking';
            cr.timer = cr.delay;
            soundEngine.sfx('step');
            this.sp(cr.x + cr.w * 0.5, cr.y + cr.h, 6, '#d9b37a', 2.4, 16, 0.16, 1);
          }
        } else if (cr.state === 'shaking') {
          cr.timer--;
          if (this.tick % 5 === 0) {
            this.sp(cr.x + Math.random() * cr.w, cr.y + cr.h, 1, '#c8a46e', 1.4, 18, 0.24, 1);
          }
          if (cr.timer <= 0) {
            cr.state = 'fallen';
            cr.timer = cr.respawn;
            soundEngine.sfx('boom');
            this.sp(cr.x + cr.w * 0.5, cr.y + cr.h * 0.5, 14, '#d9b37a', 4.5, 26, 0.25, 1);
          }
        } else if (cr.state === 'fallen') {
          cr.timer--;
          if (cr.timer <= 0) {
            if (this.ov(this.P.x, this.P.y - this.P.h, this.P.w, this.P.h, [cr.x, cr.y, cr.w, cr.h])) {
              cr.timer = 8;
            } else {
              cr.state = 'solid';
              cr.timer = 0;
              this.sp(cr.x + cr.w * 0.5, cr.y + 8, 8, '#ffe27a', 2.4, 16, -0.03, 1);
            }
          }
        }
      }

      // Pop-up Ground / Deck Retractable Blade Traps (Campaign levels)
      if (this.gameMode !== 'arena') {
        for (const gb of this.groundBlades) {
          const ph = (this.tick + gb.offset) % gb.period;
          const gy = gb.y ?? getGroundYAt(this.S, gb.x + gb.w * 0.5);
          if (ph === gb.period - 36 && Math.abs(this.P.x + 12 - (gb.x + gb.w * 0.5)) < 620) {
            soundEngine.sfx('parry');
            this.sp(gb.x + gb.w * 0.5, gy - 8, 6, '#e6eefc', 3.5, 14, -0.05, 1);
          }
          if (ph > gb.period - 36) {
            if (
              this.P.dash <= 0 &&
              this.ov(this.P.x, this.P.y - this.P.h, this.P.w, this.P.h, [gb.x + 4, gy - 36, gb.w - 8, 36])
            ) {
              this.hurt(-this.P.f * 7);
            }
          }
        }

        // Wall-Mounted Arrow / Dart Launchers
        for (const wd of this.wallDarts) {
          const ph = (this.tick + wd.offset) % wd.period;
          if (
            ph === wd.period - 1 &&
            Math.abs(this.P.x + 12 - wd.x) < 900 &&
            Math.abs(this.P.y - 30 - wd.y) < 380
          ) {
            this.EA.push({
              x: wd.x + wd.dir * 12,
              y: wd.y,
              vx: wd.dir * (wd.speed ?? 6.8),
              vy: 0,
              l: 0,
              kind: 'wall_dart',
            });
            this.sp(wd.x + wd.dir * 12, wd.y, 5, '#ffd27a', 3, 12, 0, 1);
            if (Math.abs(this.P.x + 12 - wd.x) < 620) {
              soundEngine.sfx('bow');
            }
          }
        }
      }

    // Player Arrows
    for (const a of this.AR) {
      if (this.trialEvent.kind === 'lut_sandstorm' && this.trialEvent.phase === 'active') {
        a.vx += this.trialEvent.windDir * 0.2;
      }
      a.x += a.vx;
      a.y += a.vy;
      a.vy += 0.12;
      a.l++;
      for (const d of this.DR) {
        if (!d.o && Math.hypot(a.x - d.tx, a.y - d.ty) < 28) {
          d.o = 1;
          soundEngine.sfx('crystal_shatter');
          soundEngine.sfx('gate_open');
          const idx = this.S.indexOf(d.s);
          if (idx >= 0) this.S.splice(idx, 1);
          this.triggerShake(9.5, Math.sign(a.vx) * 0.6, 0.28);
          this.hs = 8;
          this.spawnShockwave(d.tx, d.ty, 130, '#9ad8ff', 28, 4);
          this.sp(d.tx, d.ty, 42, '#9ad8ff', 9, 40, 0, 1);
          const lang = this.Q.lang ?? getLanguage();
          this.Fx.push({
            x: d.tx,
            y: d.ty - 32,
            s: lang === 'en' ? 'Stone Gate Opened!' : 'دروازهٔ سنگی گشوده شد!',
            l: 64,
            col: '#9ceeff',
          });
          this.addScore(150);
          this.grantXp(20, d.tx, d.ty - 52);
          a.l = 999;
        }
      }
      if (a.l > 900) continue;
      if (!a.hp) a.hp = new Set<string>();
      for (const rp of this.reactiveProps) {
        if (!a.hp.has(rp.id) && Math.abs(a.x - rp.x) < rp.w * 0.48 && a.y >= rp.y - rp.h && a.y <= rp.y - 10) {
          a.hp.add(rp.id);
          this.damageReactiveProps(a.x, a.y, 12, 18, 1, this.P.sg > 0 ? 'fire' : 'stone');
        }
      }
      for (const cc of this.collapsibleColumns) {
        if (!cc.collapsed && this.ov(a.x - 4, a.y - 4, 8, 8, [cc.x, cc.y, cc.w, cc.h])) {
          this.damageCollapsibleColumns(a.x, a.y, 12, 12, 1);
          a.l = 999;
          break;
        }
      }
      if (a.l <= 900 && this.damageBreakableWalls(a.x, a.y, 10, 10, 1, 'bow', this.P.sg > 0 ? 'fire' : 'stone')) {
        a.l = 999;
      }
      if (a.l > 900) continue;
      if (this.box(a.x - 2, a.y - 2, 4, 4)) {
        soundEngine.sfx('arrow_stone');
        this.sp(a.x, a.y, 5, '#d9c6a3', 3, 12, 0.08, 0);
        a.l = 999;
        continue;
      }
      for (const e of this.E) {
        if (!e.dead && !a.h.has(e) && Math.abs(a.x - (e.x + 14)) < (e.big ? 50 : 22) && a.y > e.y - (e.big ? 230 : 72) && a.y < e.y + 4) {
          this.hitE(e, 1, Math.sign(a.vx), 4, false, true);
          this.hs = 2;
          a.h.add(e);
          if (sb.bowLightningArc) {
            let closest: EnemyEntity | null = null;
            let bestD = 105;
            for (const other of this.E) {
              if (!other.dead && other !== e) {
                const od = Math.hypot(other.x - e.x, other.y - e.y);
                if (od < bestD) {
                  bestD = od;
                  closest = other;
                }
              }
            }
            if (closest) {
              this.hitE(closest, 1, Math.sign(closest.x - e.x) || 1, 2, false);
              this.sp((e.x + closest.x) * 0.5 + 14, (e.y + closest.y) * 0.5 - 32, 10, '#80c8ff', 4, 14, 0, 1);
            }
          }
          if (this.P.sg <= 0 && a.h.size > sb.bowPierceCount) {
            a.l = 999;
            break;
          }
        }
      }
    }
    this.AR = this.AR.filter((a) => a.l < 110);

    // Enemy Arrows & Boss Projectiles
    for (const a of this.EA) {
      if (this.trialEvent.kind === 'lut_sandstorm' && this.trialEvent.phase === 'active') {
        a.vx += this.trialEvent.windDir * 0.12;
      }
      a.x += a.vx;
      a.y += a.vy || 0;
      if (a.grav) a.vy = (a.vy || 0) + a.grav;
      if (a.hm && !a.reflected) {
        const dx = this.P.x + 12 - a.x;
        const dy = this.P.y - 28 - a.y;
        const d = Math.hypot(dx, dy) || 1;
        a.vx += ((dx / d) * 3.4 - a.vx) * 0.04;
        a.vy += ((dy / d) * 3.4 - a.vy) * 0.04;
      }
      a.l++;

      if (a.reflected) {
        for (const e of this.E) {
          if (!e.dead && Math.abs(a.x - (e.x + 14)) < (e.big ? 56 : 26) && a.y > e.y - (e.big ? 235 : 75) && a.y < e.y + 10) {
            if (e.big) {
              e.critWindow = Math.max(e.critWindow ?? 0, 150);
              e.st = 4;
              e.t = 0;
            }
            this.hitE(e, 3, Math.sign(a.vx) || 1, 8);
            this.sp(a.x, a.y, 18, '#e8a8ff', 6, 20, 0, 1);
            this.shk = Math.max(this.shk, 7);
            a.l = 999;
            break;
          }
        }
        continue;
      }

      if (
        this.P.dash <= 0 &&
        Math.abs(a.x - (this.P.x + 12)) < (a.kind === 'void_orb' ? 20 : a.kind === 'seismic' ? 18 : 14) &&
        (a.kind === 'seismic'
          ? Math.abs(a.y - (this.P.y - 14)) < 24
          : a.y >= this.P.y - this.P.h - (a.kind === 'void_orb' ? 8 : 4) && a.y <= this.P.y + 4)
      ) {
        if (this.P.par > 0) {
          this.recordParry();
          this.P.pcd = 0;
          this.sp(a.x, a.y, 18, '#fff3c4', 7, 18, 0, 1);
          this.farr = Math.min(100, this.farr + 14);
          this.P.en = Math.min(100, this.P.en + 12);
          this.hs = 7;
          if (a.kind === 'void_orb' || a.hm) {
            const boss = this.E.find((e) => e.big && !e.dead);
            if (boss) {
              const bdx = boss.x + 14 - a.x;
              const bdy = boss.y - 120 - a.y;
              const bd = Math.hypot(bdx, bdy) || 1;
              a.vx = (bdx / bd) * 11;
              a.vy = (bdy / bd) * 11;
              a.reflected = 1;
              a.hm = 0;
              a.l = 0;
              const lang = this.Q.lang ?? getLanguage();
              this.Fx.push({
                x: a.x,
                y: a.y - 24,
                s: lang === 'en' ? 'Magic Reflected · Critical Opening!' : 'بازتاب جادو و گشودن ضربهٔ بحرانی!',
                l: 48,
                col: '#e8b4ff',
              });
            } else {
              a.l = 999;
            }
          } else {
            a.l = 999;
          }
        } else {
          a.l = 999;
          const eaThreat = this.gameMode === 'arena' ? Math.floor((this.arenaWave - 1) / 3) : this.LV;
          const eaDmg = (a.kind === 'venom' || a.kind === 'void_orb' || a.kind === 'seismic') && eaThreat >= 4 ? 2 : eaThreat >= 4 ? 2 : 1;
          this.hurt(Math.sign(a.vx) * 6, eaDmg);
        }
      } else if (a.kind !== 'seismic' && this.box(a.x - 2, a.y - 2, 4, 4)) {
        if (a.kind === 'venom') {
          this.sp(a.x, a.y, 8, '#ff7a2e', 4, 16, 0.1, 1);
          this.damageReactiveProps(a.x, a.y, 44, 48, 1, 'fire');
        } else if (a.kind === 'void_orb') {
          this.damageReactiveProps(a.x, a.y, 44, 48, 1, 'void');
        }
        a.l = 999;
      } else if (a.kind === 'seismic' && !this.hasWalkableTerrainAt(a.x)) {
        a.l = 999;
      }
    }
    this.EA = this.EA.filter((a) => a.l < 135);

    // Steles Discovery (Story + Stele Side Quests!)
    for (const st of STONES_OF_LORE) {
      if (st.levelIndex === this.LV && !this.discoveredSet.has(st.id)) {
        const stY = st.floating ? st.y : getGroundYAt(this.S, st.x);
        if (Math.abs(this.P.x + 12 - st.x) < 42 && Math.abs(this.P.y - stY) < 58) {
          this.discoveredSet.add(st.id);
          const lang = this.Q.lang ?? getLanguage();
          const lSt = getLocalizedStele(st, lang);
          let questBanner: string | null = null;
          if (st.questId) {
            const qDef = SIDE_QUESTS.find((q) => q.id === st.questId);
            const curStatus = this.META.questStatus[st.questId];
            if (qDef && curStatus !== 'active' && curStatus !== 'completed') {
              const lQ = getLocalizedSideQuest(qDef, lang);
              this.META.questStatus[st.questId] = 'active';
              this.META.questProgress[st.questId] = this.META.questProgress[st.questId] ?? 0;
              questBanner = lang === 'en' ? `New Side Quest: ${lQ.title}` : `مأموریت فرعی جدید: ${lQ.title}`;
              this.refreshWorldRelics();
            }
          }
          this.saveMeta();
          if (this.discoveredSet.size >= 4) {
            this.award('lore-scholar');
          }
          soundEngine.sfx('stele');
          this.P.en = Math.min(100, this.P.en + 20);
          this.farr = Math.min(100, this.farr + 20);
          this.bnT = 230;
          this.bnS = questBanner ?? lSt.title;
          this.joyTimer = 110;
          this.spawnStoryBeam(st.x, '#ffe27a', 75, 40, questBanner ?? undefined);
          this.spawnShockwave(st.x, stY - 40, 140, '#ffe27a', 30, 4);
          this.Fx.push({
            x: st.x,
            y: stY - 110,
            s: lang === 'en' ? '+20 Energy · +20 Farr' : '+۲۰ نیرو و +۲۰ فرّ',
            l: 90,
          });
          this.sp(st.x, stY - 44, 28, '#ffe27a', 7, 36, -0.02, 1);
          soundEngine.say(lSt.text, st.speaker, true);
          this.emitHud();
        }
      }
    }

    // Nearby NPCs, Quest Relics & 3D Puzzle Gate check + Interaction trigger
    if (this.puzzleGate && Math.abs(this.P.x + 12 - this.puzzleGate.x) > 85) {
      this.puzzleSuppression = false;
    }
    if (
      this.puzzleGate &&
      !this.puzzleGate.solved &&
      !this.puzzleSuppression &&
      Math.abs(this.P.x + 12 - this.puzzleGate.x) < 24 &&
      Math.abs(this.P.y - getGroundYAt(this.S, this.puzzleGate.x)) < 75
    ) {
      this.enterPuzzleMode();
      return;
    }

    const stepLang = this.Q.lang ?? getLanguage();
    let foundNear: NearbyInteraction | null = null;
    if (
      this.puzzleGate &&
      Math.abs(this.P.x + 12 - this.puzzleGate.x) < 74 &&
      Math.abs(this.P.y - getGroundYAt(this.S, this.puzzleGate.x)) < 78
    ) {
      foundNear = {
        kind: 'puzzle',
        id: `puzzle:${this.LV}`,
        label: this.puzzleGate.solved
          ? stepLang === 'en'
            ? `Revisit 3D Puzzle: ${this.puzzleGate.title}`
            : `بازبینی معمای سه‌بعدی: ${this.puzzleGate.title}`
          : stepLang === 'en'
            ? `Enter 3D Puzzle: ${this.puzzleGate.title}`
            : `ورود به معمای سه‌بعدی: ${this.puzzleGate.title}`,
      };
    }
    if (!foundNear) {
      for (const rel of this.relics) {
        const relY = getGroundYAt(this.S, rel.x);
        if (!rel.completed && Math.abs(this.P.x + 12 - rel.x) < 62 && Math.abs(this.P.y - relY) < 68) {
          foundNear = {
            kind: 'relic',
            id: `relic:${rel.questId}`,
            label: stepLang === 'en' ? `Complete Quest: ${rel.title}` : `تکمیل مأموریت: ${rel.title}`,
          };
          break;
        }
      }
    }
    if (!foundNear) {
      for (const npc of this.npcs) {
        const npcY = getGroundYAt(this.S, npc.x);
        if (Math.abs(this.P.x + 12 - npc.x) < 68 && Math.abs(this.P.y - npcY) < 68) {
          const prof = getLocalizedCharacter(CHARACTERS[npc.characterId], stepLang);
          foundNear = {
            kind: 'npc',
            id: `npc:${npc.id}`,
            label: stepLang === 'en' ? `Speak with ${prof.name}` : `گفتگو با ${prof.name}`,
          };
          break;
        }
      }
    }
    if (foundNear?.id !== this.nearbyInteraction?.id) {
      this.nearbyInteraction = foundNear;
      this.emitHud();
    } else {
      this.nearbyInteraction = foundNear;
    }
    if (this.pr.interact && this.nearbyInteraction) {
      this.handleInteract();
    }

    // Ability pickups
    for (const a of this.AB) {
      if (Math.abs(this.P.x + 12 - a.x) < 28 && Math.abs(this.P.y - 26 - a.y) < 50) {
        a.t = 1;
        soundEngine.sfx('pickup');
        this.P.ab[a.k] = 1;
        this.META.abilities[a.k] = 1;
        this.saveMeta();
        this.shk = 10;
        this.hs = 10;
        const abName = getLocalizedAbilityName(a.k, stepLang);
        this.bnT = 260;
        this.bnS = stepLang === 'en' ? `New Ability — ${abName}` : `توانایی جدید — ${abName}`;
        this.joyTimer = 130;
        this.spawnStoryBeam(a.x, '#ffe27a', 90, 48);
        this.spawnShockwave(a.x, a.y, 180, '#ffe27a', 36, 5);
        this.sp(a.x, a.y, 40, '#ffe27a', 9, 40, 0, 1);
        soundEngine.say(
          stepLang === 'en' ? `You awakened the ability: ${abName}.` : `توانایی ${abName} به تو پیوست.`,
          'narrator',
          true
        );
      }
    }
    this.AB = this.AB.filter((a) => !a.t);

    // Ancient Relic Shards pickup
    for (const sh of this.worldShards) {
      if (!sh.collected && Math.abs(this.P.x + 12 - sh.x) < 34 && Math.abs(this.P.y - 26 - sh.y) < 52) {
        sh.collected = true;
        if (!this.META.collectedShardIds.includes(sh.id)) {
          this.META.collectedShardIds.push(sh.id);
        }
        this.META.shards += 1;
        this.saveMeta();
        soundEngine.sfx('pickup');
        this.joyTimer = 120;
        this.spawnShockwave(sh.x, sh.y, 150, '#7fe8ff', 32, 4);
        this.spawnStoryBeam(sh.x, '#7fe8ff', 75, 42, `✦ ${sh.name}`);
        this.sp(sh.x, sh.y, 32, '#7fe8ff', 8, 34, -0.02, 1);
        this.bnT = 200;
        this.bnS = stepLang === 'en' ? `Ancient Shard Found: ${sh.name}` : `قطعهٔ باستانی یافت شد: ${sh.name}`;
        this.Fx.push({
          x: sh.x,
          y: sh.y - 36,
          s: stepLang === 'en' ? '+1 Ancient Shard' : '+۱ قطعه باستانی',
          l: 85,
          col: '#7fe8ff',
        });
        this.grantXp(25, sh.x, sh.y - 62);
        this.award('first-shard', stepLang === 'en' ? 'Ancient Shard Seeker' : 'جویندهٔ قطعات باستانی');
        if (this.META.collectedShardIds.length >= 5) {
          this.award('shard-collector-5');
        }
        if (this.META.collectedShardIds.length >= ANCIENT_SHARDS.length) {
          this.award('shard-collector-all');
        }
        this.sayOnce(
          'shard-forge-tip',
          stepLang === 'en'
            ? `You found ${sh.name}! Upgrade your weapons at Qaren's Kayanian Forge.`
            : `${sh.name} را یافتی! در آهنگری کیانی می‌توانی سلاح خود را ارتقا دهی.`,
          'qaren',
          true
        );
        this.emitHud();
      }
    }

    // World Light Orbs ("گوهر نور") pickup
    for (const orb of this.worldLightOrbs) {
      if (!orb.collected && Math.abs(this.P.x + 12 - orb.x) < 32 && Math.abs(this.P.y - 26 - orb.y) < 44) {
        orb.collected = true;
        if (!this.META.collectedOrbIds) this.META.collectedOrbIds = [];
        if (!this.META.collectedOrbIds.includes(orb.id)) {
          this.META.collectedOrbIds.push(orb.id);
        }
        this.META.lightOrbs = (this.META.lightOrbs ?? 0) + orb.amount;
        this.saveMeta();
        soundEngine.sfx('orb');
        this.sp(orb.x, orb.y, 18, '#ffe27a', 6, 26, -0.02, 1);
        this.spawnShockwave(orb.x, orb.y, 90, '#ffe27a', 20, 3);
        this.Fx.push({
          x: orb.x,
          y: orb.y - 24,
          s: stepLang === 'en' ? `+${orb.amount} Light Orb` : `+${orb.amount} گوهر نور`,
          l: 55,
          col: '#ffe27a',
        });
        this.emitHud();
      }
    }

    // Mount Qaf Telegraphed Sky-Lightning Hazards
    if (this.gameMode !== 'arena') {
      for (const lt of this.lightningHazards) {
        const ph = (this.tick + lt.offset) % lt.period;
        if (ph === lt.period - 18) {
          lt.strikeT = 18;
          lt.hitPlayer = false;
          if (Math.abs(this.P.x + 12 - lt.x) < 680) {
            soundEngine.sfx('lightning');
          }
          const gy = getGroundYAt(this.S, lt.x);
          this.sp(lt.x, gy - 12, 16, '#bfe8ff', 6, 20, -0.04, 1);
          this.triggerShake(4.2, 0, 0.4);
        }
        const strikeT = lt.strikeT ?? 0;
        if (strikeT > 0) {
          lt.strikeT = strikeT - 1;
          const gy = getGroundYAt(this.S, lt.x);
          const ltRadius = lt.radius ?? lt.width ?? 46;
          if (
            !lt.hitPlayer &&
            lt.strikeT > 8 &&
            this.P.dash <= 0 &&
            Math.abs(this.P.x + 12 - lt.x) < ltRadius * 0.72 &&
            this.P.y <= gy + 18
          ) {
            lt.hitPlayer = true;
            if (this.P.par > 0) {
              this.recordParry();
              this.P.en = Math.min(100, this.P.en + 18);
              this.sp(this.P.x + 12, this.P.y - 30, 18, '#fff3c4', 7, 22, 0, 1);
              this.Fx.push({
                x: lt.x,
                y: this.P.y - 70,
                s: stepLang === 'en' ? 'Lightning Parried!' : 'دفع صاعقه!',
                l: 42,
                col: '#bfe8ff',
              });
            } else {
              this.hurt((Math.sign(this.P.x + 12 - lt.x) || 1) * 7, 1, 10, 'lightning');
            }
          }
        }
      }
    }

    // Savepoints
    for (const a of this.SV) {
      const svY = getGroundYAt(this.S, a.x);
      if (!a.on && Math.abs(this.P.x + 12 - a.x) < 34 && Math.abs(this.P.y - svY) < 46) {
        a.on = 1;
        this.saveAt(a.x - 12);
        soundEngine.sfx('bell');
        this.bnT = 200;
        this.bnS = stepLang === 'en' ? 'Sanctuary Checkpoint Activated' : 'نقطه‌ی ذخیره فعال شد';
        this.sayOnce(
          'sv-brazier-lit',
          stepLang === 'en'
            ? 'The Sanctuary Brazier is lit; you will return here if you fall.'
            : 'آتشدان پناه روشن شد؛ در صورت سقوط از اینجا بازمی‌گردی.',
          'narrator'
        );
        this.sp(a.x, svY - 40, 30, '#ffd27a', 8, 36, -0.02, 1);
      }
    }

    // Water of Life (Prince-of-Persia–style Fountains of Life + permanent +1 Max Heart on first drink)
    for (let fIdx = 0; fIdx < this.WF.length; fIdx++) {
      const w = this.WF[fIdx];
      const wfY = typeof w.y === 'number' ? w.y : getGroundYAt(this.S, w.x);
      if (!w.u && Math.abs(this.P.x + 12 - w.x) < 42 && Math.abs(this.P.y - wfY) < 48) {
        w.u = 1;
        const fountainKey = `${this.LV}-${fIdx}`;
        if (!this.META.claimedFountains) this.META.claimedFountains = [];
        let gainedMaxHeart = false;
        if (!this.META.claimedFountains.includes(fountainKey)) {
          this.META.claimedFountains.push(fountainKey);
          if ((this.META.fountainHpBonus ?? 0) < 7) {
            this.META.fountainHpBonus = (this.META.fountainHpBonus ?? 0) + 1;
            gainedMaxHeart = true;
          }
          this.saveMeta();
        }
        const maxHpNow = this.getMaxHp();
        const prevHp = this.P.hp;
        this.P.hp = maxHpNow;
        const healedHp = Math.max(0, this.P.hp - prevHp);
        this.P.en = Math.min(100, this.P.en + 40);
        this.P.vx = 0;
        this.P.vy = 0;
        this.keys = {};
        this.bowAiming = false;
        this.bowPendingRelease = false;
        soundEngine.sfx('heal');
        this.sayOnce(
          'wf-drink',
          stepLang === 'en'
            ? 'Water of Life consumed; your vitality expands and strength returns.'
            : 'آب حیات نوشیده شد؛ ظرفیت جان تو افزون گشت و نیرویت بازگشت.',
          'narrator',
          true,
          { targetDurationMs: 3400 }
        );
        this.activeFountainCutscene = {
          levelIndex: this.LV,
          fountainIdx: fIdx,
          healedHp,
          energyGain: 40,
          gainedMaxHeart,
        };
        this.emitHud();
        break;
      }
    }

    // Chests (Strictly +1 HP Health Potion only; zero arrows)
    for (const c of this.CH) {
      const chY = typeof c.y === 'number' ? c.y : getGroundYAt(this.S, c.x);
      if (!c.o && Math.abs(this.P.x + 12 - c.x) < 32 && Math.abs(this.P.y - chY) < 38) {
        c.o = 1;
        soundEngine.sfx('chest');
        const maxHp = this.getMaxHp();
        if (this.P.hp < maxHp) {
          this.P.hp = Math.min(maxHp, this.P.hp + 1);
          this.Fx.push({
            x: c.x,
            y: chY - 82,
            s: stepLang === 'en' ? '+1 Health Potion' : '+۱ معجون سلامتی',
            l: 75,
            col: '#ff96a8',
          });
        } else {
          this.P.en = Math.min(100, this.P.en + 15);
          this.Fx.push({
            x: c.x,
            y: chY - 82,
            s: stepLang === 'en' ? 'Full HP · +15 Energy' : 'جان کامل · +۱۵ نیرو',
            l: 70,
            col: '#ffe27a',
          });
        }
        this.sp(c.x, chY - 20, 24, '#ff96a8', 6, 26, 0.05, 1);
        this.emitHud();
      }
    }

    // Dedicated World Quivers (تیردان‌های تیر)
    for (const q of this.quivers) {
      if (!q.collected && Math.abs(this.P.x + 12 - q.x) < 34 && Math.abs(this.P.y - q.y) < 48) {
        q.collected = true;
        const arrowCap = this.getMaxArrows();
        const prevAr = this.P.ar;
        this.P.ar = Math.min(arrowCap, this.P.ar + q.arrows);
        const gained = Math.max(1, this.P.ar - prevAr);
        soundEngine.sfx('pickup');
        this.spawnShockwave(q.x, q.y - 20, 100, '#7fe8ff', 22, 3);
        this.sp(q.x, q.y - 20, 20, '#7fe8ff', 6, 24, -0.02, 1);
        this.Fx.push({
          x: q.x,
          y: q.y - 68,
          s:
            this.P.ar >= arrowCap && this.P.ar === prevAr
              ? stepLang === 'en'
                ? 'Quiver Full'
                : 'تیردان پُر است'
              : stepLang === 'en'
                ? `+${gained} Arrows (Quiver)`
                : `+${gained} تیر از تیردان`,
          l: 72,
          col: '#7fe8ff',
        });
        this.emitHud();
      }
    }

    // Secret Floor Proximity Tremor & Ancient Dust Particle Effect
    let bestProx = 0;
    let bestHint: string | null = null;
    let nearestEntrance: SecretChestWorldState | null = null;
    for (const sc of this.secretChests) {
      if (!sc.opened) {
        const dx = Math.abs(this.P.x + 12 - sc.entranceX);
        const dy = Math.abs(this.P.y - sc.entranceY);
        const dist = Math.hypot(dx * 0.85, dy * 1.15);
        if (dist < 380) {
          const p = Math.max(0, Math.min(1, 1 - dist / 380));
          if (p > bestProx) {
            bestProx = p;
            bestHint = getLocalizedSecretHint(this.LV, sc.hintFa, stepLang);
            nearestEntrance = sc;
          }
        }
        if (Math.abs(this.P.x + 12 - sc.chestX) < 38 && Math.abs(this.P.y - sc.chestY) < 48) {
          sc.opened = true;
          sc.openAnim = 0.03;
          soundEngine.sfx('chest');
          soundEngine.sfx('surge');
          this.triggerShake(9.2, 0, 0.55);
          this.spawnShockwave(sc.chestX, sc.chestY - 24, 220, '#ffe27a', 38, 5);
          this.sp(sc.chestX, sc.chestY - 24, 48, '#ffd95e', 9, 44, -0.02, 1);
          this.sp(sc.chestX, sc.chestY - 30, 22, '#7fe8ff', 7, 36, -0.03, 1);
          this.joyTimer = 140;
        }
      }
      if (sc.opened && sc.openAnim < 1) {
        sc.openAnim = Math.min(1, sc.openAnim + 0.03);
        if (this.tick % 2 === 0) {
          this.sp(
            sc.chestX + (Math.random() - 0.5) * 26,
            sc.chestY - 22 - sc.openAnim * 26,
            3,
            '#ffe780',
            4.6,
            28,
            -0.05,
            1
          );
        }
        if (sc.openAnim >= 0.92 && !sc.modalTriggered) {
          sc.modalTriggered = true;
          const relic = getAncientRelicById(sc.relicId);
          if (relic) {
            this.openSecretRelicShowcase(relic, sc);
          }
        }
      }
    }
    const prevHint = this.secretHintLabel;
    this.secretProximity = bestProx;
    this.secretHintLabel = bestHint;
    if (bestProx > 0 && nearestEntrance) {
      // Sustained tectonic screen tremor intensifying as Haman nears the secret tower/crypt
      const tremorCadence = bestProx > 0.5 ? 2 : 4;
      if (this.tick % tremorCadence === 0) {
        this.triggerShake(
          1.4 + bestProx * 4.4,
          Math.sin(this.tick * 0.41) * (0.35 + bestProx * 0.8),
          0.65
        );
      }
      const deepPulseCadence = Math.max(24, Math.round(52 - bestProx * 26));
      if (this.tick % deepPulseCadence === 0) {
        this.triggerShake(3.2 + bestProx * 4.8, (Math.random() - 0.5) * 1.4, 0.9);
        if (bestProx > 0.42) soundEngine.sfx('step');
      }
      // Swirling ancient tomb dust plumes rising from entrance masonry & drifting around hero
      const dustColors = ['#e8cfa0', '#d9b468', '#cbb07a', '#ffe699', '#7fe8ff'];
      const dustCadence = Math.max(2, Math.round(8 - bestProx * 6));
      if (this.tick % dustCadence === 0) {
        const burst = bestProx > 0.55 ? 2 : 1;
        this.sp(
          nearestEntrance.entranceX + (Math.random() - 0.5) * 76,
          nearestEntrance.entranceY - 4 - Math.random() * 44,
          burst,
          dustColors[Math.floor(Math.random() * dustColors.length)],
          1.8 + bestProx * 2.2,
          38,
          -0.025,
          Math.random() < 0.35 ? 1 : 0
        );
        this.sp(
          this.P.x + 12 + (Math.random() - 0.5) * 130,
          this.P.y - 10 - Math.random() * 75,
          1,
          Math.random() < 0.78 ? '#e8cfa0' : '#ffe28a',
          1.4 + bestProx * 1.6,
          34,
          -0.018,
          0
        );
      }
      if (!nearestEntrance.discoveredTremorPlayed && bestProx > 0.32) {
        nearestEntrance.discoveredTremorPlayed = true;
        soundEngine.sfx('bell');
        this.triggerShake(6.5, 0, 0.6);
        this.sp(nearestEntrance.entranceX, nearestEntrance.entranceY - 22, 24, '#e8cfa0', 5.2, 40, -0.02, 0);
        this.bnT = 185;
        this.bnS =
          stepLang === 'en'
            ? '✦ Earth tremor & ancient dust: a secret chamber entrance is nearby!'
            : '✦ لرزش زمین و گردوغبار باستانی: ورودی طبقهٔ مخفی همین نزدیکی است!';
        this.emitHud();
      }
    } else if (prevHint !== null) {
      this.emitHud();
    }

    // Orbs
    for (const o of this.Orb) {
      o.l++;
      o.x += o.vx;
      o.y += o.vy;
      const tx = this.P.x + 12;
      const ty = this.P.y - 28;
      const dx = tx - o.x;
      const dy = ty - o.y;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, o.l / 18);
      o.vx += ((dx / d) * 13 * k - o.vx) * 0.12;
      o.vy += ((dy / d) * 13 * k - o.vy) * 0.12;
      if (o.l > 18 && d < 20) {
        this.P.en = Math.min(100, this.P.en + o.v);
        o.d = 1;
        this.sp(tx, ty, 4, '#d9a8ff', 3, 12, 0, 1);
      }
    }
    this.Orb = this.Orb.filter((o) => !o.d);

    for (const f of this.Fx) {
      f.y -= 0.5;
      f.l--;
    }
    this.Fx = this.Fx.filter((f) => f.l > 0);
    if (this.Fx.length > 55) this.Fx = this.Fx.slice(-55);
    if (this.EA.length > 70) this.EA = this.EA.slice(-70);
    if (this.AR.length > 40) this.AR = this.AR.slice(-40);

    for (const r of this.Rk) {
      r.t++;
      const rGround = getGroundYAt(this.S, r.x);
      if (r.kind === 'eruption') {
        if (r.t === 49) {
          soundEngine.sfx('boom');
          this.shk = Math.max(this.shk, 7);
          this.sp(r.x, rGround - 14, 16, '#ff8030', 6, 28, -0.08, 1);
          this.damageReactiveProps(r.x, rGround - 40, 68, 150, 3, 'fire');
        }
        if (r.t >= 49 && r.t <= 82) {
          if (r.t % 4 === 0) this.sp(r.x + (Math.random() - 0.5) * 18, rGround - Math.random() * 140, 2, '#ffb850', 2, 18, -0.05, 1);
          if (Math.abs(r.x - (this.P.x + 12)) < 26 && this.P.y > rGround - 150 && this.P.y <= rGround + 24) {
            this.hurt(Math.sign(this.P.x + 12 - r.x || 1) * 7);
          }
        }
        if (r.t > 84) r.d = 1;
      } else if (r.kind === 'void_rift') {
        if (r.t === 47) {
          soundEngine.sfx('surge');
          this.shk = Math.max(this.shk, 6);
          this.sp(r.x, rGround - 80, 18, '#c87eff', 7, 26, 0, 1);
          this.damageReactiveProps(r.x, rGround - 80, 74, 210, 3, 'void');
        }
        if (r.t >= 47 && r.t <= 76) {
          if (Math.abs(r.x - (this.P.x + 12)) < 24 && this.P.y > 40) {
            this.hurt(Math.sign(this.P.x + 12 - r.x || 1) * 7);
          }
        }
        if (r.t > 78) r.d = 1;
      } else {
        if (r.t > 45) {
          r.vy += 0.9;
          r.y += r.vy;
          if (Math.abs(r.x - (this.P.x + 12)) < 28 && Math.abs(r.y - (this.P.y - 26)) < 44) {
            this.hurt(Math.sign(this.P.x + 12 - r.x || 1) * 7);
          }
          if (r.y >= rGround) {
            r.d = 1;
            this.sp(r.x, rGround, 14, r.kind === 'ice' ? '#bff0ff' : '#c9a46a', 6, 26, 0.2, r.kind === 'ice' ? 1 : 0);
            this.shk = Math.max(this.shk, 6);
            this.damageReactiveProps(r.x, rGround - 20, 60, 95, 2, r.kind === 'ice' ? 'frost' : 'stone');
          }
        }
      }
    }
    this.Rk = this.Rk.filter((r) => !r.d);

    for (const w of this.WV) {
      w.x += w.d * (w.spd ?? 5);
      w.l = (w.l || 0) + 1;
      const wGround = getGroundYAt(this.S, w.x);
      if ((w.l || 0) % 10 === 1) {
        const wEl: ReactiveDamageElement = w.kind === 'frost' ? 'frost' : w.kind === 'fire' ? 'fire' : w.kind === 'void' ? 'void' : 'stone';
        this.damageReactiveProps(w.x, wGround - 20, 20, 40, 1, wEl);
      }
      if (this.P.y > wGround - 12 && this.P.y <= wGround + 24 && Math.abs(this.P.x + 12 - w.x) < 22) {
        if (this.P.par > 0) {
          this.recordParry();
          this.P.pcd = 0;
          this.sp(w.x, wGround - 18, 16, '#fff3c4', 6, 18, 0, 1);
          this.farr = Math.min(100, this.farr + 14);
          this.P.en = Math.min(100, this.P.en + 10);
          const nearBoss = this.E.find((be) => be.big && be.act && !be.dead && Math.abs(be.x + 14 - (this.P.x + 12)) < 260);
          if (nearBoss) {
            nearBoss.critWindow = Math.max(nearBoss.critWindow ?? 0, 120);
            if (nearBoss.finalSeal === 1 && nearBoss.bt === 2) {
              nearBoss.finalSeal = 2;
              nearBoss.guard = 0;
              nearBoss.st = 4;
              nearBoss.t = 0;
              this.Fx.push({
                x: nearBoss.x + 14,
                y: nearBoss.y - 210,
                s: stepLang === 'en' ? 'Void Wave Parried! Critical Window Open!' : 'موج تاریکی دفع شد! ضربهٔ بحرانی آزاد است!',
                l: 75,
                col: '#ffe27a',
              });
            } else {
              this.Fx.push({
                x: w.x,
                y: wGround - 48,
                s: stepLang === 'en' ? 'Wave Parried! Critical Opening!' : 'دفع موج! فرصت ضربهٔ بحرانی!',
                l: 48,
                col: '#ffe27a',
              });
            }
          }
          w.l = 999;
        } else {
          this.hurt(w.d * 8, 1, 14, 'hurt', true);
        }
      }
    }
    this.WV = this.WV.filter((w) => (w.l || 0) < 130);

    if (this.gameMode === 'timeattack') {
      const EX = LEVELS[this.LV].ex;
      if (this.P.x >= EX) {
        if (this.okToExit()) {
          this.finishTimeAttack();
        } else {
          this.P.x = EX - 1;
          if (this.tick % 60 === 0) {
            this.Fx.push({
              x: EX - 40,
              y: this.P.y - 84,
              s: stepLang === 'en' ? 'Defeat the realm guardian first' : 'ابتدا نگهبان پایانی را شکست بده',
              l: 60,
              col: '#ffd27a',
            });
          }
        }
      }
    } else if (this.gameMode !== 'arena') {
      const EX = LEVELS[this.LV].ex;
      if (this.P.x >= EX) {
        if (this.okToExit()) {
          if (this.LV < LEVELS.length - 1) this.nextLevel();
          else this.endGame('win');
        } else {
          this.P.x = EX - 1;
          if (this.tick % 60 === 0) {
            this.Fx.push({
              x: EX - 40,
              y: this.P.y - 84,
              s: stepLang === 'en' ? 'Defeat the realm guardian first' : 'ابتدا نگهبان پایانی را شکست بده',
              l: 60,
              col: '#ffd27a',
            });
          }
        }
      }
    }
  }

  private bossAI(e: EnemyEntity): void {
    const dx = this.P.x + 12 - (e.x + 14);
    const ad = Math.abs(dx);
    const isAdv = this.isAdv();
    const diffWu = isAdv ? 0.84 : 1.18;
    const diffCw = isAdv ? 0.76 : 1.2;
    const diffMove = isAdv ? 1.12 : 0.92;
    const ph = e.hp < (e.mhp || 26) * (isAdv ? 0.58 : 0.48) ? 1 : 0;
    const k = (ph ? 0.72 : 1) * diffWu;
    const bt = e.bt || 0;
    const lang = this.Q.lang ?? getLanguage();
    const dlg = getLocalizedBossDialogue(bt, lang);

    if (ph && !e.phaseSpoken) {
      e.phaseSpoken = 1;
      soundEngine.say(dlg.phase2, dlg.speaker, true);
      const p2Col =
        bt === 2
          ? '#c070ff'
          : bt === 3
            ? '#ff9e42'
            : bt === 4
              ? '#e8c456'
              : bt === 5
                ? '#7fe8ff'
                : bt === 6
                  ? '#f6d98a'
                  : '#ff4050';
      this.spawnShockwave(e.x + 14, e.y - 90, 260, p2Col, 40, 5);
      this.spawnStoryBeam(e.x + 14, p2Col, 65, 52);
      this.Fx.push({
        x: e.x + 14,
        y: e.y - 210,
        s: lang === 'en' ? 'Phase II Fury!' : 'مرحله‌ی دوم خشم!',
        l: 90,
      });
    }
    if (!e.act) {
      if (ad < 650) {
        e.act = 1;
        this.tookDamageInBossFight = false;
        this.shk = bt === 3 || bt === 5 ? 15 : 12;
        soundEngine.sfx(bt === 3 || bt === 5 ? 'haman_slam' : 'roar');
        this.spawnShockwave(
          e.x + 14,
          e.y - 80,
          240,
          bt === 0
            ? '#9be8ff'
            : bt === 1
              ? '#ff6a30'
              : bt === 3
                ? '#ff9e42'
                : bt === 4
                  ? '#e8c456'
                  : bt === 5
                    ? '#8ee8ff'
                    : bt === 6
                      ? '#f6d98a'
                      : '#d070ff',
          38,
          5
        );
        this.bnT = 220;
        this.bnS = lang === 'en' ? `${dlg.name} Awoke!` : `${dlg.name} بیدار شد!`;
        soundEngine.say(dlg.intro, dlg.speaker, true);
        this.award(
          `boss-awaken-${bt}`,
          lang === 'en' ? `Encounter with ${dlg.name}` : `رویارویی با ${dlg.name}`
        );
      }
      return;
    }

    e.fl--;
    e.t++;
    e.cw--;
    e.parryGlint = 0;
    if (e.critWindow && e.critWindow > 0) e.critWindow--;
    if (e.finalSeal === 1) e.guard = 999;
    else if (e.guard && e.guard > 0) e.guard--;
    const go = (s: number, m?: number) => {
      e.st = s;
      e.t = 0;
      e.cn = 0;
      if (m) e.mv = m;
      if (s === 0 || s === 4) e.comboStep = 0;
      if (s === 1) soundEngine.sfx('roar');
    };
    const shatterOnParry = () => {
      go(4);
      e.parryGlint = 0;
      e.critWindow = e.finalSeal === 2 ? 190 : 165;
      this.inv = Math.max(this.inv, 26);
      this.P.pcd = 0;
      this.P.en = Math.min(100, this.P.en + 18);
      if (e.finalSeal === 1) {
        e.finalSeal = 2;
        e.guard = 0;
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 210,
          s:
            lang === 'en'
              ? 'Perfect Parry! Final Seal Broken — Deliver Final Critical!'
              : 'دفع کامل! سپر پایانی شکست — ضربهٔ بحرانی نهایی!',
          l: 85,
          col: '#ffe27a',
        });
      } else if (e.guard && e.guard > 0) {
        e.guard = 0;
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 210,
          s:
            lang === 'en'
              ? 'Sharp Parry! Boss Armor Shattered — Critical Opening!'
              : 'دفع دقیق! سپر باس شکست — فرصت ضربهٔ بحرانی!',
          l: 75,
          col: '#ffe27a',
        });
      } else {
        this.Fx.push({
          x: e.x + 14,
          y: e.y - 205,
          s:
            lang === 'en'
              ? 'Sharp Parry! Attack Negated — Critical Window Open!'
              : 'دفع دقیق! حملهٔ باس خنثی شد — ضربهٔ بحرانی آزاد!',
          l: 75,
          col: '#ffe27a',
        });
      }
      this.recordParry();
      soundEngine.sfx('parry');
      soundEngine.sfx('boom');
      this.hs = 15;
      this.triggerShake(10.5, -e.d, 0.28);
      this.spawnShockwave(e.x + 14, e.y - 105, 225, '#fff3c4', 32, 5);
      this.sp(this.P.x + 12, this.P.y - 34, 34, '#fff3c4', 8.5, 24, 0, 1);
      this.farr = Math.min(100, this.farr + 30);
    };

    // =========================================================================
    // BOSS 0: دیو سپید (Div-e Sepid) — Heavy Seismic Grappler & Frost Colossus
    // mv 1: Club Cleave | mv 2: Earthshaker Leap Slam | mv 3: Rampage Wall-Stun Charge
    // mv 4: Stalactite Boulder Barrage | mv 5: Frost-Stone Armor Stance
    // =========================================================================
    if (bt === 0) {
      if (e.st === 0) {
        e.ty2 = 0;
        e.d = Math.sign(dx) || 1;
        e.x = Math.max(
          e.a,
          Math.min(e.b, e.x + e.d * (e.finalSeal === 1 ? 2.1 : ph ? 1.65 : 1.15) * diffMove)
        );
        if (e.cw <= 0) {
          if (e.finalSeal === 1) {
            go(1, ad < 175 ? 1 : 2);
          } else {
            const r = Math.random();
            if (ad < 150) {
              go(1, r < 0.52 ? 1 : !e.guard && r < 0.78 ? 5 : 2);
            } else {
              go(1, r < 0.34 ? 2 : r < 0.68 ? 3 : 4);
            }
          }
        }
      } else if (e.st === 1) {
        if (e.mv === 1 || e.mv === 2 || e.mv === 3) e.parryGlint = 1;
        const wuT = [0, 34, 42, 48, 46, 32][e.mv || 1] * k;
        if (e.t > wuT) {
          go(2);
          if (e.mv === 2) {
            e.tx = Math.max(e.a + 40, Math.min(e.b - 40, this.P.x));
            e.vx2 = (e.tx - e.x) / 34;
          } else if (e.mv === 4) {
            const cnt = ph && isAdv ? 6 : ph ? 5 : 4;
            for (let i = 0; i < cnt; i++) {
              this.Rk.push({
                x: Math.max(e.a, Math.min(e.b, this.P.x + 12 + (i - (cnt - 1) / 2) * 145 + (Math.random() - 0.5) * 40)),
                y: -60,
                vy: 0,
                t: 0,
                kind: 'ice',
              });
            }
          } else if (e.mv === 5) {
            e.guard = ph ? 210 : 170;
            this.spawnShockwave(e.x + 14, e.y - 100, 145, '#9be8ff', 24, 4);
            this.Fx.push({
              x: e.x + 14,
              y: e.y - 195,
              s: lang === 'en' ? 'Frost Carapace!' : 'پوستهٔ یخین!',
              l: 55,
              col: '#9be8ff',
            });
          }
        }
      } else if (e.st === 2) {
        const m = e.mv || 1;
        if (m === 1) {
          if (e.t === 6) {
            this.damageReactiveProps(e.x + 14 + e.d * 70, GY - 60, 105, 120, 2, 'frost');
          }
          if (!e.cn && e.t < 15 && ad < 126 && Math.abs(this.P.y - e.y) < 95) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 9, 1, 16, 'hurt', true);
            }
          }
          if (e.t > 20) go(3);
        } else if (m === 2) {
          const prog = Math.min(1, e.t / 34);
          e.x = Math.max(e.a, Math.min(e.b, e.x + (e.vx2 || 0)));
          e.ty2 = -Math.sin(prog * Math.PI) * 165;
          if (e.t >= 34) {
            e.ty2 = 0;
            this.shk = 16;
            soundEngine.sfx('boom');
            this.spawnShockwave(e.x + 14, GY - 10, 210, '#9be8ff', 30, 5);
            this.sp(e.x + 14, GY - 8, 24, '#d9f4ff', 7, 26, 0.14, 1);
            this.damageReactiveProps(e.x + 14, GY - 20, 195, 165, 3, 'frost');
            const spd = (ph ? 6.4 : 5) * (isAdv ? 1.12 : 0.94);
            this.WV.push({ x: e.x + 14, d: -1, spd, kind: 'frost' }, { x: e.x + 14, d: 1, spd, kind: 'frost' });
            if (ph) {
              const iceCount = isAdv ? 3 : 2;
              for (let i = 0; i < iceCount; i++) {
                this.Rk.push({
                  x: Math.max(e.a + 24, Math.min(e.b - 24, this.P.x + 12 + (i - (iceCount - 1) / 2) * 115)),
                  y: -60,
                  vy: 0,
                  t: 14,
                  kind: 'ice',
                });
              }
            }
            if (Math.abs(this.P.x + 12 - (e.x + 14)) < 84 && Math.abs(this.P.y - GY) < 55) {
              if (this.P.par > 0) {
                shatterOnParry();
              } else {
                this.hurt((Math.sign(this.P.x + 12 - (e.x + 14)) || 1) * 10, 1, 20, 'hurt', true);
              }
            } else {
              go(3);
            }
            if (e.st === 2) go(3);
          }
        } else if (m === 3) {
          e.x += e.d * (ph ? 12.5 : 9.5) * (isAdv ? 1.08 : 0.94);
          if (e.t % 4 === 0) this.sp(e.x + 14 - e.d * 30, GY - 8, 3, '#cde8ff', 3, 14, 0.1);
          if (e.t % 7 === 1) this.damageReactiveProps(e.x + 14, GY - 60, 68, 120, 2, 'stone');
          if (!e.cn && ad < 52 && Math.abs(this.P.y - e.y) < 82) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 10, 2, 18, 'hurt', true);
            }
          }
          if (e.st === 2 && (e.x <= e.a || e.x >= e.b)) {
            e.x = Math.max(e.a, Math.min(e.b, e.x));
            this.shk = 16;
            this.hs = 8;
            soundEngine.sfx('boom');
            this.damageReactiveProps(e.x + 14, GY - 60, 155, 150, 3, 'stone');
            if (ph && isAdv) {
              this.WV.push(
                { x: e.x + 14, d: -1, spd: 5.8, kind: 'frost' },
                { x: e.x + 14, d: 1, spd: 5.8, kind: 'frost' }
              );
            }
            this.Fx.push({
              x: e.x + 14,
              y: e.y - 190,
              s: lang === 'en' ? 'Wall Slam & Stun!' : 'برخورد و گیجی!',
              l: 60,
              col: '#ffe27a',
            });
            go(4);
          } else if (e.st === 2 && e.t > 46) go(3);
        } else if (m === 4) {
          if (e.t > 55) go(3);
        } else if (m === 5) {
          if (e.t > 20) go(3);
        }
      } else if (e.st === 3) {
        e.ty2 = 0;
        if (e.t > 32 * k) {
          go(0);
          e.cw = Math.round((e.finalSeal === 1 ? 18 : ph ? 34 : 68) * diffCw);
        }
      } else if (e.st === 4) {
        e.ty2 = 0;
        if (e.t > Math.round((e.finalSeal === 2 ? 175 : 135) * (isAdv ? 0.85 : 1.15))) {
          go(0);
          e.cw = Math.round(32 * diffCw);
        }
      }
      return;
    }

    // =========================================================================
    // BOSS 1: ضحاک ماردوش (Zahhak) — Serpent King & Volcanic Tyrant
    // mv 1: Twin Serpent Long-Lunge | mv 2: Crimson Scimitar Whirlwind Dash
    // mv 3: Volcanic Magma Eruption Pillars | mv 4: Arcing Serpent Venom/Fire Volley
    // =========================================================================
    if (bt === 1) {
      if (e.st === 0) {
        e.d = Math.sign(dx) || 1;
        e.x = Math.max(
          e.a,
          Math.min(e.b, e.x + e.d * (e.finalSeal === 1 ? 2.4 : ph ? 2.2 : 1.5) * diffMove)
        );
        if (e.cw <= 0) {
          if (e.finalSeal === 1) {
            go(1, ad < 210 ? 1 : 2);
          } else {
            const r = Math.random();
            if (ad < 210) {
              go(1, r < 0.55 ? 1 : r < 0.8 ? 2 : 3);
            } else {
              go(1, r < 0.38 ? 4 : r < 0.72 ? 3 : 2);
            }
          }
        }
      } else if (e.st === 1) {
        if (e.mv === 1 || e.mv === 2) e.parryGlint = 1;
        const wuT = [0, 30, 36, 44, 38][e.mv || 1] * k;
        if (e.t > wuT) {
          go(2);
          if (e.mv === 3) {
            const cnt = ph && isAdv ? 5 : ph ? 4 : 3;
            for (let i = 0; i < cnt; i++) {
              const rx = Math.max(e.a + 30, Math.min(e.b - 30, this.P.x + 12 + (i - (cnt - 1) / 2) * 125));
              this.Rk.push({ x: rx, y: GY, vy: 0, t: 0, kind: 'eruption' });
            }
          } else if (e.mv === 4) {
            const shots = ph && isAdv ? 5 : ph ? 4 : 3;
            for (let i = 0; i < shots; i++) {
              const spread = i - (shots - 1) / 2;
              this.EA.push({
                x: e.x + 14 + e.d * 34,
                y: e.y - 165,
                vx: e.d * (4.2 + i * 1.1),
                vy: -4.2 - Math.abs(spread) * 1.1,
                grav: 0.16,
                kind: 'venom',
                l: 0,
              });
            }
            this.sp(e.x + 14 + e.d * 34, e.y - 165, 16, '#ff6830', 5, 18, 0.05, 1);
          }
        }
      } else if (e.st === 2) {
        const m = e.mv || 1;
        if (m === 1) {
          if (e.t === 6) {
            this.damageReactiveProps(e.x + 14 + e.d * 85, GY - 70, 115, 130, 2, 'fire');
          }
          if (e.t === 10 && ph) {
            this.WV.push({ x: e.x + 14 + e.d * 40, d: e.d, spd: isAdv ? 6.8 : 5.6, kind: 'fire' });
          }
          if (!e.cn && e.t < 15 && ad < 190 && Math.abs(this.P.y - e.y) < 105) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 9, 2, 16, 'hurt', true);
            }
          }
          if (e.st === 2 && e.t > 22) go(3);
        } else if (m === 2) {
          e.x = Math.max(e.a, Math.min(e.b, e.x + e.d * (ph ? 13 : 10) * (isAdv ? 1.08 : 0.94)));
          if (e.t % 2 === 0) this.sp(e.x + 14, e.y - 90, 2, '#ff4838', 3, 14, 0, 1);
          if (e.t % 7 === 1) this.damageReactiveProps(e.x + 14, GY - 70, 72, 125, 2, 'fire');
          if (!e.cn && ad < 66 && Math.abs(this.P.y - e.y) < 88) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 9, 2, 16, 'hurt', true);
            }
          }
          if (e.st === 2 && e.t === 24 && ph) {
            this.WV.push({ x: e.x + 14, d: e.d, spd: isAdv ? 6.8 : 5.8, kind: 'fire' });
          }
          if (e.st === 2 && (e.t > 26 || e.x <= e.a + 8 || e.x >= e.b - 8)) go(3);
        } else if (m === 3) {
          if (e.t > 58) go(3);
        } else if (m === 4) {
          if (e.t > 30) go(3);
        }
      } else if (e.st === 3) {
        if (e.t > 26 * k) {
          go(0);
          e.cw = Math.round((e.finalSeal === 1 ? 16 : ph ? 30 : 58) * diffCw);
        }
      } else if (e.st === 4) {
        if (e.t > Math.round((e.finalSeal === 2 ? 170 : 125) * (isAdv ? 0.85 : 1.15))) {
          go(0);
          e.cw = Math.round(28 * diffCw);
        }
      }
      return;
    }

    // =========================================================================
    // BOSS 3: دیو اکوان (Div-e Akvan) — Hyrcanian Forest Colossus with Handleless Spiked Iron Ball
    // mv 1: Overhead Spiked-Ball Earth Slam | mv 2: Chained Tethered Spiked-Ball Hurl
    // mv 3: Meteor Spiked-Ball Leap Smash  | mv 4: Double Ground-Pound Tremor
    // =========================================================================
    if (bt === 3) {
      const cx = e.x + 14;
      const bodyY = e.y + (e.ty2 || 0);
      e.ballAng = (e.ballAng || 0) + (e.st === 1 ? 0.24 : e.st === 2 ? 0.34 : 0.08);

      const slamGroundAt = (ix: number, dmg: number, shkPow: number, sendWave = true) => {
        const clampedX = Math.max(e.a - 40, Math.min(e.b + 40, ix));
        const iy = getGroundYAt(this.S, clampedX);
        soundEngine.sfx('haman_slam');
        this.triggerShake(Math.min(12.5, 7.5 + shkPow * 0.18), 0, 1);
        this.hs = Math.max(this.hs, 7);
        this.spawnShockwave(clampedX, iy - 10, 215, '#ff9e42', 32, 6);
        this.sp(clampedX, iy - 12, 28, '#e89838', 8, 28, 0.16, 1);
        this.sp(clampedX, iy - 8, 18, '#7ab85a', 6, 22, 0.14, 0);
        this.weather.applyImpulse(clampedX, iy - 25, this.cam, 260, 4.5, e.d);
        this.damageReactiveProps(clampedX, iy - 40, 140, 150, 3, 'stone');
        if (sendWave) {
          const spd = (ph ? 6.2 : 4.9) * (isAdv ? 1.12 : 0.94);
          this.WV.push(
            { x: clampedX, d: -1, spd, kind: 'earth' },
            { x: clampedX, d: 1, spd, kind: 'earth' }
          );
        }
        const heroX = this.P.x + 12;
        if (Math.abs(heroX - clampedX) < 92 && Math.abs(this.P.y - iy) < 72) {
          if (this.P.par > 0) {
            shatterOnParry();
          } else {
            this.hurt((Math.sign(heroX - clampedX) || e.d) * 11, dmg, Math.max(24, shkPow + 4), 'haman_hit', true);
          }
        }
      };

      if (e.st === 0) {
        e.ty2 = 0;
        e.d = Math.sign(dx) || 1;
        e.x = Math.max(
          e.a,
          Math.min(e.b, e.x + e.d * (e.finalSeal === 1 ? 2.15 : ph ? 1.85 : 1.32) * diffMove)
        );
        e.ballX = e.x + 14 + e.d * 62 + Math.sin(this.tick * 0.08) * 10;
        e.ballY = e.y - 46 + Math.cos(this.tick * 0.11) * 14;
        if (e.cw <= 0) {
          if (e.finalSeal === 1) {
            go(1, ad < 185 ? 1 : 2);
          } else {
            const r = Math.random();
            if (ad < 185) {
              go(1, r < 0.48 ? 1 : r < 0.78 ? 4 : 3);
            } else {
              go(1, r < 0.45 ? 2 : r < 0.78 ? 3 : 4);
            }
          }
          soundEngine.sfx('haman_whirl');
        }
      } else if (e.st === 1) {
        if (e.mv === 1 || e.mv === 2 || e.mv === 3) e.parryGlint = 1;
        const wuT = [0, 36, 38, 42, 34][e.mv || 1] * k;
        const p = Math.min(1, e.t / Math.max(1, wuT));
        const orbitR = 54 + p * 18;
        const spinA = this.tick * 0.28;
        e.ballX = cx + Math.cos(spinA) * orbitR * 0.75 + e.d * 24;
        e.ballY = bodyY - 175 - p * 38 + Math.sin(spinA) * 18;
        if (e.t > wuT) {
          go(2);
          if (e.mv === 3) {
            e.tx = Math.max(e.a + 45, Math.min(e.b - 45, this.P.x));
            e.vx2 = (e.tx - e.x) / 34;
          }
        }
      } else if (e.st === 2) {
        const m = e.mv || 1;
        if (m === 1) {
          const p = Math.min(1, e.t / 12);
          const targetX = cx + e.d * 112;
          const targetY = getGroundYAt(this.S, targetX) - 24;
          e.ballX = cx + e.d * (28 + 84 * p);
          e.ballY = e.y - 210 + (targetY - (e.y - 210)) * (p * p);
          if (e.t === 12) {
            slamGroundAt(targetX, 2, 22, true);
          }
          if (e.st === 2 && e.t > 28) go(3);
        } else if (m === 2) {
          const dur = 44;
          const prog = Math.min(1, e.t / dur);
          const ext = Math.sin(prog * Math.PI);
          const reach = ph ? 360 : 310;
          const bx = Math.max(e.a - 30, Math.min(e.b + 30, cx + e.d * (42 + ext * reach)));
          const by = getGroundYAt(this.S, bx) - 38 - Math.sin(prog * Math.PI * 2) * 16;
          e.ballX = bx;
          e.ballY = by;
          if (e.t === Math.floor(dur * 0.5)) {
            soundEngine.sfx('haman_slam');
            this.shk = Math.max(this.shk, 16);
            this.sp(bx, by, 20, '#ffae48', 7, 20, 0.12, 1);
            this.damageReactiveProps(bx, by, 70, 90, 2, 'stone');
            if (ph) {
              this.WV.push({ x: bx, d: e.d, spd: isAdv ? 6.4 : 5.2, kind: 'earth' });
            }
          }
          if (!e.cn && Math.abs(this.P.x + 12 - bx) < 46 && Math.abs(this.P.y - 30 - by) < 52) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 10, 1, 18, 'haman_hit', true);
            }
          }
          if (e.st === 2 && e.t > dur) go(3);
        } else if (m === 3) {
          const prog = Math.min(1, e.t / 34);
          e.x = Math.max(e.a, Math.min(e.b, e.x + (e.vx2 || 0)));
          e.ty2 = -Math.sin(prog * Math.PI) * 172;
          e.ballX = e.x + 14 + e.d * 36;
          e.ballY = e.y + e.ty2 - (prog < 0.72 ? 204 : 28);
          if (e.t >= 34) {
            e.ty2 = 0;
            slamGroundAt(e.x + 14 + e.d * 36, 2, 26, true);
            if (ph) {
              const rockCnt = isAdv ? 4 : 3;
              for (let i = 0; i < rockCnt; i++) {
                this.Rk.push({
                  x: Math.max(e.a, Math.min(e.b, this.P.x + 12 + (i - (rockCnt - 1) / 2) * 140)),
                  y: -60,
                  vy: 0,
                  t: 0,
                  kind: 'rock',
                });
              }
            }
            if (e.st === 2) go(3);
          }
        } else if (m === 4) {
          if (e.t < 18) {
            const p1 = Math.min(1, e.t / 7);
            const sx1 = cx + e.d * 92;
            e.ballX = cx + e.d * (24 + 68 * p1);
            e.ballY = e.y - 175 + (getGroundYAt(this.S, sx1) - 24 - (e.y - 175)) * p1;
            if (e.t === 7) slamGroundAt(sx1, 1, 20, true);
          } else {
            const p2b = Math.min(1, (e.t - 18) / 8);
            const sx2 = cx - e.d * 78;
            e.ballX = cx - e.d * (20 + 58 * p2b);
            e.ballY = e.y - 170 + (getGroundYAt(this.S, sx2) - 24 - (e.y - 170)) * p2b;
            if (e.t === 26) {
              slamGroundAt(sx2, 2, 22, true);
              if (ph && isAdv) {
                for (let i = 0; i < 2; i++) {
                  this.Rk.push({
                    x: Math.max(e.a + 24, Math.min(e.b - 24, this.P.x + 12 + (i === 0 ? -95 : 95))),
                    y: -60,
                    vy: 0,
                    t: 12,
                    kind: 'rock',
                  });
                }
              }
            }
          }
          if (e.st === 2 && e.t > 38) go(3);
        }
      } else if (e.st === 3) {
        e.ty2 = 0;
        e.ballX = cx + e.d * 56;
        e.ballY = e.y - 44;
        if (e.t > 30 * k) {
          go(0);
          e.cw = Math.round((e.finalSeal === 1 ? 18 : ph ? 32 : 62) * diffCw);
        }
      } else if (e.st === 4) {
        e.ty2 = 0;
        e.ballX = cx + e.d * 48;
        e.ballY = e.y - 26;
        if (e.t > Math.round((e.finalSeal === 2 ? 175 : 130) * (isAdv ? 0.85 : 1.15))) {
          go(0);
          e.cw = Math.round(30 * diffCw);
        }
      }
      return;
    }

    // =========================================================================
    // BOSS 4: عقرب‌شاهِ سراب (Aqrab-Shah, Scorpion King of Lut Desert)
    // mv 1: Double Pincer Lunge | mv 2: Mirage Burrow Ambush
    // mv 3: Venom Stinger Fan Volley | mv 4: Desert Sand-Wave Cyclone
    // =========================================================================
    if (bt === 4) {
      if (e.st === 0) {
        e.ty2 = 0;
        e.d = Math.sign(dx) || 1;
        e.x = Math.max(
          e.a,
          Math.min(e.b, e.x + e.d * (e.finalSeal === 1 ? 2.45 : ph ? 2.25 : 1.55) * diffMove)
        );
        if (e.cw <= 0) {
          if (e.finalSeal === 1) {
            go(1, ad < 210 ? 1 : 2);
          } else {
            const r = Math.random();
            if (ad < 190) {
              go(1, r < 0.56 ? 1 : r < 0.8 ? 4 : 2);
            } else {
              go(1, r < 0.38 ? 3 : r < 0.72 ? 2 : 4);
            }
          }
        }
      } else if (e.st === 1) {
        if (e.mv === 1 || e.mv === 2) e.parryGlint = 1;
        const wuT = [0, 30, 40, 36, 38][e.mv || 1] * k;
        if (e.mv === 2) {
          e.ty2 = Math.min(95, (e.t / Math.max(1, wuT)) * 95);
          if (e.t % 4 === 0) this.sp(e.x + 14, e.y - 6, 3, '#e8c468', 3, 18, 0.1);
        }
        if (e.t > wuT) {
          go(2);
          if (e.mv === 2) {
            e.tx = Math.max(e.a + 50, Math.min(e.b - 50, this.P.x));
          } else if (e.mv === 3) {
            const shots = ph && isAdv ? 6 : ph ? 5 : 4;
            for (let i = 0; i < shots; i++) {
              const spread = i - (shots - 1) / 2;
              this.EA.push({
                x: e.x + 14 + e.d * 30,
                y: e.y - 165,
                vx: e.d * (4.4 + i * 1.05),
                vy: -4.4 - Math.abs(spread) * 1.0,
                grav: 0.15,
                kind: 'venom',
                l: 0,
              });
            }
            this.sp(e.x + 14 + e.d * 28, e.y - 165, 16, '#9ce842', 5, 18, 0.05, 1);
          } else if (e.mv === 4) {
            soundEngine.sfx('boom');
            this.shk = 12;
            const spd = (ph ? 6.6 : 5.2) * (isAdv ? 1.12 : 0.94);
            this.WV.push(
              { x: e.x + 14, d: -1, spd, kind: 'earth' },
              { x: e.x + 14, d: 1, spd, kind: 'earth' }
            );
            this.spawnShockwave(e.x + 14, e.y - 24, 210, '#e8c456', 28, 5);
            this.damageReactiveProps(e.x + 14, GY - 40, 160, 140, 2, 'stone');
          }
        }
      } else if (e.st === 2) {
        const m = e.mv || 1;
        if (m === 1) {
          e.x = Math.max(e.a, Math.min(e.b, e.x + e.d * (ph ? 9.5 : 7.5) * (isAdv ? 1.08 : 0.94)));
          if (!e.cn && e.t < 18 && ad < 128 && Math.abs(this.P.y - e.y) < 92) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 9, 2, 16, 'hurt', true);
            }
          }
          if (e.st === 2 && e.t > 22) go(3);
        } else if (m === 2) {
          if (e.t < 26) {
            const target = e.tx ?? this.P.x;
            e.x += (target - e.x) * 0.16;
            e.ty2 = 95;
            if (e.t % 3 === 0) this.sp(e.x + 14, GY - 6, 4, '#f0c668', 4, 18, 0.1);
          } else if (e.t === 26) {
            e.ty2 = 0;
            soundEngine.sfx('boom');
            this.shk = 14;
            this.spawnShockwave(e.x + 14, GY - 16, 185, '#f0c668', 28, 5);
            this.sp(e.x + 14, GY - 14, 28, '#e8c468', 8, 26, 0.14, 1);
            this.WV.push(
              { x: e.x + 14, d: -1, spd: (ph ? 5.8 : 4.6) * (isAdv ? 1.12 : 0.94), kind: 'earth' },
              { x: e.x + 14, d: 1, spd: (ph ? 5.8 : 4.6) * (isAdv ? 1.12 : 0.94), kind: 'earth' }
            );
            if (ph || isAdv) {
              for (const vxOut of [-4.2, 0, 4.2]) {
                this.EA.push({
                  x: e.x + 14,
                  y: GY - 34,
                  vx: vxOut,
                  vy: -5.8,
                  grav: 0.18,
                  kind: 'venom',
                  l: 0,
                });
              }
            }
            if (Math.abs(this.P.x + 12 - (e.x + 14)) < 82 && Math.abs(this.P.y - GY) < 78) {
              if (this.P.par > 0) {
                shatterOnParry();
              } else {
                this.hurt((Math.sign(this.P.x + 12 - (e.x + 14)) || 1) * 9, 2, 16, 'hurt', true);
              }
            }
          }
          if (e.st === 2 && e.t > 38) go(3);
        } else if (m === 3) {
          if (e.t > 28) go(3);
        } else if (m === 4) {
          if (e.t > 24) go(3);
        }
      } else if (e.st === 3) {
        e.ty2 = 0;
        if (e.t > 28 * k) {
          go(0);
          e.cw = Math.round((e.finalSeal === 1 ? 16 : ph ? 30 : 58) * diffCw);
        }
      } else if (e.st === 4) {
        e.ty2 = 0;
        if (e.t > Math.round((e.finalSeal === 2 ? 170 : 125) * (isAdv ? 0.85 : 1.15))) {
          go(0);
          e.cw = Math.round(28 * diffCw);
        }
      }
      return;
    }

    // =========================================================================
    // BOSS 5: بهمن‌دیوِ البرز (Bahman-Div, Glacier Giant of Alborz)
    // mv 1: Glacier Greataxe Cleave | mv 2: Avalanche Leap Slam
    // mv 3: Crystalline Ice Shield + Icicle Hail | mv 4: Blizzard Horn Charge
    // =========================================================================
    if (bt === 5) {
      if (e.st === 0) {
        e.ty2 = 0;
        e.d = Math.sign(dx) || 1;
        e.x = Math.max(
          e.a,
          Math.min(e.b, e.x + e.d * (e.finalSeal === 1 ? 2.1 : ph ? 1.75 : 1.25) * diffMove)
        );
        if (e.cw <= 0) {
          if (e.finalSeal === 1) {
            go(1, ad < 185 ? 1 : 2);
          } else {
            const r = Math.random();
            if (ad < 175) {
              go(1, r < 0.5 ? 1 : !e.guard && r < 0.8 ? 3 : 2);
            } else {
              go(1, r < 0.36 ? 2 : r < 0.7 ? 4 : 3);
            }
          }
        }
      } else if (e.st === 1) {
        if (e.mv === 1 || e.mv === 2 || e.mv === 4) e.parryGlint = 1;
        const wuT = [0, 34, 42, 34, 46][e.mv || 1] * k;
        if (e.t > wuT) {
          go(2);
          if (e.mv === 2) {
            e.tx = Math.max(e.a + 40, Math.min(e.b - 40, this.P.x));
            e.vx2 = (e.tx - e.x) / 34;
          } else if (e.mv === 3) {
            e.guard = ph ? 210 : 175;
            this.spawnShockwave(e.x + 14, e.y - 105, 160, '#7fe8ff', 26, 4);
            this.Fx.push({
              x: e.x + 14,
              y: e.y - 195,
              s: lang === 'en' ? 'Alborz Frost Sphere!' : 'سپهرِ یخین البرز!',
              l: 60,
              col: '#9be8ff',
            });
            const cnt = ph && isAdv ? 6 : ph ? 5 : 4;
            for (let i = 0; i < cnt; i++) {
              this.Rk.push({
                x: Math.max(e.a, Math.min(e.b, this.P.x + 12 + (i - (cnt - 1) / 2) * 140)),
                y: -60,
                vy: 0,
                t: 0,
                kind: 'ice',
              });
            }
            if (ph) {
              const fSpd = isAdv ? 6.2 : 5.0;
              this.WV.push(
                { x: e.x + 14, d: -1, spd: fSpd, kind: 'frost' },
                { x: e.x + 14, d: 1, spd: fSpd, kind: 'frost' }
              );
            }
          }
        }
      } else if (e.st === 2) {
        const m = e.mv || 1;
        if (m === 1) {
          if (e.t === 6) {
            this.damageReactiveProps(e.x + 14 + e.d * 75, GY - 60, 110, 125, 2, 'frost');
          }
          if (!e.cn && e.t < 15 && ad < 134 && Math.abs(this.P.y - e.y) < 98) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 9, 2, 16, 'hurt', true);
            }
          }
          if (e.st === 2 && e.t > 21) go(3);
        } else if (m === 2) {
          const prog = Math.min(1, e.t / 34);
          e.x = Math.max(e.a, Math.min(e.b, e.x + (e.vx2 || 0)));
          e.ty2 = -Math.sin(prog * Math.PI) * 168;
          if (e.t >= 34) {
            e.ty2 = 0;
            this.shk = 15;
            soundEngine.sfx('haman_slam');
            this.spawnShockwave(e.x + 14, GY - 10, 220, '#8ceeff', 32, 5);
            this.sp(e.x + 14, GY - 8, 26, '#d9f6ff', 7, 26, 0.14, 1);
            this.damageReactiveProps(e.x + 14, GY - 20, 195, 165, 3, 'frost');
            const spd = (ph ? 6.6 : 5.1) * (isAdv ? 1.12 : 0.94);
            this.WV.push(
              { x: e.x + 14, d: -1, spd, kind: 'frost' },
              { x: e.x + 14, d: 1, spd, kind: 'frost' }
            );
            if (Math.abs(this.P.x + 12 - (e.x + 14)) < 86 && Math.abs(this.P.y - GY) < 58) {
              if (this.P.par > 0) {
                shatterOnParry();
              } else {
                this.hurt((Math.sign(this.P.x + 12 - (e.x + 14)) || 1) * 10, 2, 20, 'haman_hit', true);
              }
            }
            if (e.st === 2) go(3);
          }
        } else if (m === 3) {
          if (e.t > 44) go(3);
        } else if (m === 4) {
          e.x += e.d * (ph ? 12.2 : 9.4) * (isAdv ? 1.08 : 0.94);
          if (e.t % 4 === 0) this.sp(e.x + 14 - e.d * 30, GY - 8, 3, '#cde8ff', 3, 14, 0.1);
          if (e.t % 7 === 1) this.damageReactiveProps(e.x + 14, GY - 60, 68, 120, 2, 'frost');
          if (!e.cn && ad < 54 && Math.abs(this.P.y - e.y) < 84) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 10, 2, 18, 'hurt', true);
            }
          }
          if (e.st === 2 && (e.x <= e.a || e.x >= e.b)) {
            e.x = Math.max(e.a, Math.min(e.b, e.x));
            this.shk = 14;
            soundEngine.sfx('boom');
            this.Fx.push({
              x: e.x + 14,
              y: e.y - 190,
              s: lang === 'en' ? 'Avalanche Slam & Stun!' : 'برخورد بهمن و گیجی!',
              l: 60,
              col: '#ffe27a',
            });
            go(4);
          } else if (e.st === 2 && e.t > 46) go(3);
        }
      } else if (e.st === 3) {
        e.ty2 = 0;
        if (e.t > 30 * k) {
          go(0);
          e.cw = Math.round((e.finalSeal === 1 ? 18 : ph ? 32 : 62) * diffCw);
        }
      } else if (e.st === 4) {
        e.ty2 = 0;
        if (e.t > Math.round((e.finalSeal === 2 ? 175 : 130) * (isAdv ? 0.85 : 1.15))) {
          go(0);
          e.cw = Math.round(30 * diffCw);
        }
      }
      return;
    }

    // =========================================================================
    // BOSS 6: سپهبد تاریکِ پاسارگاد (Dark Immortal Marshal of Pasargadae)
    // mv 1: Golden Shield Bash & Cleave | mv 2: Shadow Lance Dash Thrust
    // mv 3: Cursed Arrow Fan Volley | mv 4: Fallen Farr Pillars + Shield Guard
    // =========================================================================
    if (bt === 6) {
      if (e.st === 0) {
        e.d = Math.sign(dx) || 1;
        e.x = Math.max(
          e.a,
          Math.min(e.b, e.x + e.d * (e.finalSeal === 1 ? 2.35 : ph ? 2.1 : 1.5) * diffMove)
        );
        if (e.cw <= 0) {
          if (e.finalSeal === 1) {
            go(1, ad < 195 ? 1 : 2);
          } else {
            const r = Math.random();
            if (ad < 190) {
              go(1, r < 0.52 ? 1 : !e.guard && r < 0.8 ? 4 : 2);
            } else {
              go(1, r < 0.36 ? 2 : r < 0.72 ? 3 : 4);
            }
          }
        }
      } else if (e.st === 1) {
        if (e.mv === 1 || e.mv === 2) e.parryGlint = 1;
        const wuT = [0, 30, 34, 38, 40][e.mv || 1] * k;
        if (e.t > wuT) {
          go(2);
          if (e.mv === 3) {
            const bolts = ph && isAdv ? 6 : ph ? 5 : 4;
            for (let i = 0; i < bolts; i++) {
              const ang = -0.38 + (i / Math.max(1, bolts - 1)) * 0.76;
              this.EA.push({
                x: e.x + 14 + e.d * 34,
                y: e.y - 120,
                vx: e.d * Math.cos(ang) * 7.6,
                vy: Math.sin(ang) * 3.4 - 0.6,
                kind: 'arrow',
                l: 0,
              });
            }
          } else if (e.mv === 4) {
            e.guard = ph ? 185 : 145;
            this.Fx.push({
              x: e.x + 14,
              y: e.y - 195,
              s: lang === 'en' ? 'Immortal Golden Shield!' : 'سپر زرین جاویدان!',
              l: 55,
              col: '#f6d98a',
            });
            const rifts = ph && isAdv ? 5 : ph ? 4 : 3;
            for (let i = 0; i < rifts; i++) {
              const rx = Math.max(e.a + 40, Math.min(e.b - 40, this.P.x + 12 + (i - (rifts - 1) / 2) * 155));
              this.Rk.push({ x: rx, y: GY, vy: 0, t: 0, kind: 'void_rift' });
            }
          }
        }
      } else if (e.st === 2) {
        const m = e.mv || 1;
        if (m === 1) {
          if (!e.cn && e.t < 16 && ad < 138 && Math.abs(this.P.y - e.y) < 96) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 9, 2, 16, 'hurt', true);
            }
          }
          if (e.st === 2 && e.t > 21) {
            if (ph && !e.comboStep) {
              e.comboStep = 1;
              e.d = Math.sign(dx) || e.d;
              e.st = 1;
              e.mv = 2;
              e.cn = 0;
              e.t = Math.floor(14 * k);
              soundEngine.sfx('roar');
            } else {
              go(3);
            }
          }
        } else if (m === 2) {
          e.x = Math.max(e.a, Math.min(e.b, e.x + e.d * (ph ? 13.5 : 10.5) * (isAdv ? 1.08 : 0.94)));
          if (e.t % 2 === 0) this.sp(e.x + 14, e.y - 90, 2, '#f6d98a', 3, 14, 0, 1);
          if (!e.cn && ad < 66 && Math.abs(this.P.y - e.y) < 88) {
            e.cn = 1;
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt(e.d * 9, 2, 16, 'hurt', true);
            }
          }
          if (e.st === 2 && e.t === 22 && ph) {
            this.WV.push({ x: e.x + 14, d: e.d, spd: isAdv ? 6.8 : 6.0, kind: 'void' });
          }
          if (e.st === 2 && (e.t > 26 || e.x <= e.a + 8 || e.x >= e.b - 8)) go(3);
        } else if (m === 3) {
          if (e.t > 28) go(3);
        } else if (m === 4) {
          if (e.t > 48) go(3);
        }
      } else if (e.st === 3) {
        if (e.t > 26 * k) {
          go(0);
          e.cw = Math.round((e.finalSeal === 1 ? 16 : ph ? 28 : 54) * diffCw);
        }
      } else if (e.st === 4) {
        if (e.t > Math.round((e.finalSeal === 2 ? 170 : 125) * (isAdv ? 0.85 : 1.15))) {
          go(0);
          e.cw = Math.round(28 * diffCw);
        }
      }
      return;
    }

    // =========================================================================
    // BOSS 2: اهریمن (Ahriman, Sovereign of Void) — Levitating Arcane Warper
    // mv 1: Void Blink Teleport + Shadow Ring | mv 2: Parry-Deflectable Homing Void Orbs
    // mv 3: Abyssal Void Rift Pillars | mv 4: Astral Shockwave Eclipse Pulse (parryable close)
    // =========================================================================
    if (e.st === 0) {
      e.d = Math.sign(dx) || 1;
      const idealDir = e.finalSeal === 1 ? (ad < 240 ? -e.d : ad > 360 ? e.d : 0) : ad < 210 ? -e.d : ad > 420 ? e.d : 0;
      e.x = Math.max(e.a, Math.min(e.b, e.x + idealDir * (ph ? 2.1 : 1.4) * diffMove));
      if (e.cw <= 0) {
        if (e.finalSeal === 1) {
          go(1, ad < 130 ? 4 : 2);
        } else {
          const r = Math.random();
          if (ad < 150) {
            go(1, r < 0.65 ? 1 : 4);
          } else {
            go(1, r < 0.34 ? 2 : r < 0.68 ? 3 : r < 0.85 ? 1 : 4);
          }
        }
      }
    } else if (e.st === 1) {
      if (e.mv === 2 || e.mv === 4) e.parryGlint = 1;
      const wuT = [0, 26, 36, 44, 40][e.mv || 1] * k;
      if (e.t > wuT) {
        go(2);
        if (e.mv === 1) {
          this.sp(e.x + 14, e.y - 120, 28, '#c070ff', 7, 26, 0, 1);
          const flank = this.P.x > (e.a + e.b) / 2 ? e.a + 90 : e.b - 90;
          e.x = Math.max(e.a + 30, Math.min(e.b - 30, flank));
          e.d = Math.sign(this.P.x + 12 - (e.x + 14)) || 1;
          soundEngine.sfx('surge');
          this.spawnShockwave(e.x + 14, e.y - 110, 175, '#c070ff', 28, 4);
          this.sp(e.x + 14, e.y - 120, 28, '#e8b4ff', 7, 26, 0, 1);
          this.damageReactiveProps(e.x + 14, GY - 80, 155, 160, 2, 'void');
          if (ph) {
            this.WV.push(
              { x: e.x + 14, d: -1, spd: isAdv ? 6.2 : 5.5, kind: 'void' },
              { x: e.x + 14, d: 1, spd: isAdv ? 6.2 : 5.5, kind: 'void' }
            );
            this.Rk.push({
              x: Math.max(e.a + 40, Math.min(e.b - 40, this.P.x + 12)),
              y: GY,
              vy: 0,
              t: 0,
              kind: 'void_rift',
            });
          }
        } else if (e.mv === 2) {
          const orbs = ph && isAdv ? 5 : ph ? 4 : 3;
          for (let i = 0; i < orbs; i++) {
            const ang = -1.2 + i * (2.4 / Math.max(1, orbs - 1));
            this.EA.push({
              x: e.x + 14 + e.d * 30,
              y: e.y - 150 + (i - 1) * 28,
              vx: e.d * 2.8,
              vy: Math.sin(ang) * 2.2,
              hm: 1,
              kind: 'void_orb',
              l: 0,
            });
          }
        } else if (e.mv === 3) {
          const rifts = ph && isAdv ? 5 : ph ? 4 : 3;
          for (let i = 0; i < rifts; i++) {
            const rx = Math.max(e.a + 40, Math.min(e.b - 40, this.P.x + 12 + (i - (rifts - 1) / 2) * 165));
            this.Rk.push({ x: rx, y: GY, vy: 0, t: 0, kind: 'void_rift' });
          }
        } else if (e.mv === 4) {
          this.shk = 12;
          const spd = (ph ? 6.8 : 5.4) * (isAdv ? 1.12 : 0.94);
          this.WV.push({ x: e.x + 14, d: -1, spd, kind: 'void' }, { x: e.x + 14, d: 1, spd, kind: 'void' });
          this.spawnShockwave(e.x + 14, e.y - 110, 230, '#d080ff', 30, 4);
          this.damageReactiveProps(e.x + 14, GY - 80, 210, 180, 3, 'void');
          if (ad < 130 && Math.abs(this.P.y - e.y) < 105) {
            if (this.P.par > 0) {
              shatterOnParry();
            } else {
              this.hurt((Math.sign(dx) || 1) * 9, 2, 16, 'hurt', true);
            }
          }
        }
      }
    } else if (e.st === 2) {
      const m = e.mv || 1;
      if (m === 1 && e.t > 20) go(3);
      else if (m === 2 && e.t > 34) go(3);
      else if (m === 3 && e.t > 56) go(3);
      else if (m === 4 && e.t > 28) go(3);
    } else if (e.st === 3) {
      if (e.t > 26 * k) {
        go(0);
        e.cw = Math.round((e.finalSeal === 1 ? 18 : ph ? 28 : 55) * diffCw);
      }
    } else if (e.st === 4) {
      if (e.t > Math.round((e.finalSeal === 2 ? 170 : 120) * (isAdv ? 0.85 : 1.15))) {
        go(0);
        e.cw = Math.round(28 * diffCw);
      }
    }
  }

  private checkPerfectDash(): void {
    if (this.perfectDashAwarded || !this.P || this.P.dash <= 0) return;
    const px = this.P.x + 12;
    const py = this.P.y - 26;
    let dodged = false;

    for (const e of this.E) {
      if (!e.dead && e.st === 2 && Math.abs(e.x + 14 - px) < (e.big ? 115 : 58) && Math.abs(e.y - 28 - py) < 88) {
        dodged = true;
        break;
      }
    }
    if (!dodged) {
      for (const a of this.EA) {
        if (!a.reflected && Math.abs(a.x - px) < 28 && Math.abs(a.y - py) < 36) {
          dodged = true;
          break;
        }
      }
    }
    if (!dodged && this.gameMode !== 'arena') {
      for (const j of LEVELS[this.LV].fj || []) {
        const ph = (this.tick + j[2]) % j[1];
        if (ph > j[1] - 40) {
          const jy = getGroundYAt(this.S, j[0]);
          if (Math.abs(px - j[0]) < 32 && this.P.y > jy - 135 && this.P.y <= jy + 22) {
            dodged = true;
            break;
          }
        }
      }
      if (!dodged) {
        for (const p of LEVELS[this.LV].pe || []) {
          const pose = evalPendulumPose(p, this.tick);
          if (Math.hypot(pose.tx - px, pose.ty - py) < 44) {
            dodged = true;
            break;
          }
        }
      }
    }
    if (!dodged) {
      for (const fw of this.wallFlames) {
        const ph = (this.tick + fw.offset) % fw.period;
        if (ph > fw.period - 44) {
          const minX = Math.min(fw.x, fw.x + fw.dir * fw.range);
          const maxX = Math.max(fw.x, fw.x + fw.dir * fw.range);
          if (this.P.x + this.P.w > minX && this.P.x < maxX && Math.abs(this.P.y - 24 - fw.y) < 34) {
            dodged = true;
            break;
          }
        }
      }
    }
    if (!dodged) {
      for (const fr of this.flameWheels) {
        for (let k = 0; k < fr.arms; k++) {
          const ang = this.tick * fr.spd + (k * Math.PI * 2) / fr.arms;
          const fx = fr.x + Math.cos(ang) * fr.r * 0.85;
          const fy = fr.y + Math.sin(ang) * fr.r * 0.85;
          if (Math.hypot(fx - px, fy - py) < 32) {
            dodged = true;
            break;
          }
        }
        if (dodged) break;
      }
    }
    if (!dodged) {
      for (const w of this.WV) {
        const wgY = getGroundYAt(this.S, w.x);
        if (Math.abs(px - w.x) < 30 && this.P.y > wgY - 22 && this.P.y <= wgY + 24) {
          dodged = true;
          break;
        }
      }
    }
    if (!dodged && this.gameMode !== 'arena') {
      for (const gb of this.groundBlades) {
        const ph = (this.tick + gb.offset) % gb.period;
        if (ph > gb.period - 36) {
          const gy = gb.y ?? getGroundYAt(this.S, gb.x + gb.w * 0.5);
          if (this.ov(this.P.x, this.P.y - this.P.h, this.P.w, this.P.h, [gb.x, gy - 40, gb.w, 42])) {
            dodged = true;
            break;
          }
        }
      }
    }

    if (dodged) {
      this.perfectDashAwarded = true;
      this.P.en = Math.min(100, this.P.en + 8);
      this.farr = Math.min(100, this.farr + 8);
      soundEngine.sfx('parry');
      this.sp(px, py, 16, '#7fe8ff', 6, 20, 0, 1);
      const lang = this.Q.lang ?? getLanguage();
      this.Fx.push({
        x: px,
        y: py - 42,
        s: lang === 'en' ? 'Perfect Dash! +8 Energy' : 'دَش عالی! +۸ نیرو',
        l: 48,
        col: '#7fe8ff',
      });
      this.emitHud();
    }
  }

  private hasWalkableTerrainAt(x: number): boolean {
    return hasWalkableGroundAt(this.S, x);
  }

  private syncEnemyGround(e: EnemyEntity, prevX: number): void {
    const cx = e.x + 14;
    const hitWall = this.S.some((s) => s.length === 4 && this.ov(e.x + 2, e.y - 44, 24, 34, s));
    if (hitWall) {
      e.x = prevX;
      e.d = -e.d;
      return;
    }
    const surfY = getWalkableSurfaceNear(this.S, cx, e.y);
    if (surfY !== null) {
      if (surfY <= e.y) e.y = surfY;
      else e.y = Math.min(surfY, e.y + 7);
      return;
    }
    if (!this.hasWalkableTerrainAt(cx)) {
      e.x = prevX;
      e.d = -e.d;
      return;
    }
    const gy = getGroundYAt(this.S, cx);
    if (Math.abs(e.y - gy) > 36) {
      e.x = prevX;
      e.d = -e.d;
      return;
    }
    if (gy <= e.y) {
      e.y = gy;
    } else {
      e.y = Math.min(gy, e.y + 7);
    }
  }

  private tryStartFlankVault(e: EnemyEntity, sd: number, ad: number, threatLv: number): boolean {
    if (e.st !== 0 || (e.flankCd ?? 0) > 0 || ad < 38 || ad > 165 || Math.abs(this.P.y - e.y) > 58) {
      return false;
    }
    const minX = e.arenaMinX ?? e.a - 60;
    const maxX = e.arenaMaxX !== undefined ? e.arenaMaxX - 26 : e.b + 60;
    const rawTarget = this.P.x + sd * (58 + Math.round(Math.random() * 34));
    const targetX = Math.max(minX, Math.min(maxX, rawTarget));
    if (Math.abs(targetX - e.x) < 68) return false;
    if (!this.hasWalkableTerrainAt(targetX + 14)) return false;
    const targetGround = getGroundYAt(this.S, targetX + 14);
    if (Math.abs(targetGround - e.y) > 32) return false;
    if (this.S.some((s) => s.length === 4 && this.ov(targetX + 2, e.y - 44, 24, 34, s))) return false;
    if (
      this.combatGates.some(
        (cg) => !cg.unlocked && Math.min(e.x, targetX) < cg.x && Math.max(e.x, targetX) + 28 > cg.x
      )
    ) {
      return false;
    }
    e.st = 5;
    e.t = 0;
    e.leapStartX = e.x;
    e.leapTargetX = targetX;
    e.leapProg = 0;
    e.leapY = 0;
    e.d = sd;
    e.flankCd = Math.max(90, 190 - threatLv * 18);
    this.sp(e.x + 14, e.y - 6, 7, '#e2cfa0', 2.8, 14, 0.08, 0);
    return true;
  }

  private typeAI(e: EnemyEntity): void {
    const prevX = e.x;
    e.fl--;
    e.t++;
    const dx = this.P.x + 12 - (e.x + 14);
    const ad = Math.abs(dx);
    const sd = Math.sign(dx) || 1;
    const ty = e.ty;
    const df = e.df || 0;
    const isAdv = this.isAdv();
    const diffPace = isAdv ? 0.8 : 1.18;
    const diffMove = isAdv ? 1.14 : 0.9;
    const threatLv = this.gameMode === 'arena' ? Math.floor((this.arenaWave - 1) / 3) : this.LV;
    const stdEnemyDmg = threatLv >= 3 ? 2 : 1;
    const eliteEnemyDmg = threatLv >= 4 ? 3 : threatLv >= 1 ? 2 : 1;
    const minXBound = e.arenaMinX ?? e.a - 80;
    const maxXBound = e.arenaMaxX !== undefined ? e.arenaMaxX - 24 : e.b + 80;
    e.x = Math.max(minXBound, Math.min(maxXBound, e.x + e.kb));
    e.kb *= this.trialEvent.kind === 'alborz_blizzard' && this.trialEvent.phase === 'active' ? 0.93 : 0.8;
    const mx = (v: number) => {
      e.x = Math.max(minXBound, Math.min(maxXBound, e.x + v));
    };

    if (ty === 'a') {
      e.d = sd;
      e.cw--;
      if (e.st === 0) {
        e.leapY = 0;
        if ((isAdv || threatLv >= 2) && ad < 92 && Math.abs(this.P.y - e.y) < 60 && e.cw <= 15) {
          // Close-range curved dagger counter or evasive vault over player
          if (Math.random() < 0.48 && this.tryStartFlankVault(e, sd, ad, threatLv)) {
            return;
          }
          e.st = 7;
          e.t = 0;
          e.comboStep = 0;
          return;
        }
        if (ad < 235) mx(-sd * (1.75 + 0.75 * df) * diffMove);
        else if (ad > 390) mx(sd * (1.25 + 0.35 * df) * diffMove);
        if (e.cw <= 0 && ad < 620 && Math.abs(this.P.y - e.y) < 170) {
          e.st = 1;
          e.t = 0;
          e.comboStep = 0;
        }
      } else if (e.st === 5) {
        const p = Math.min(1, e.t / 20);
        const ease = p * p * (3 - 2 * p);
        e.x = (e.leapStartX ?? prevX) + ((e.leapTargetX ?? prevX) - (e.leapStartX ?? prevX)) * ease;
        e.x = Math.max(minXBound, Math.min(maxXBound, e.x));
        e.leapY = -Math.sin(p * Math.PI) * 52;
        if (p >= 1) {
          e.leapY = 0;
          e.d = Math.sign(this.P.x + 12 - (e.x + 14)) || -sd;
          e.st = 1;
          e.t = 14;
        }
        return;
      } else if (e.st === 7) {
        // Archer close-range curved dagger slash + backstep
        if (e.t === 11) {
          mx(sd * 22);
          if (Math.abs(this.P.x + 12 - (e.x + 14)) < 54 && Math.abs(this.P.y - e.y) < 55) {
            if (this.P.par > 0) {
              e.st = 4;
              e.t = 0;
              this.hs = 10;
              this.recordParry();
              this.sp(this.P.x + 12, this.P.y - 34, 18, '#fff3c4', 7, 18, 0, 1);
            } else {
              this.hurt(sd * 7, stdEnemyDmg);
            }
          }
        } else if (e.t > 12) {
          mx(-sd * 3.2 * diffMove);
        }
        if (e.st === 7 && e.t > 24) {
          e.st = 0;
          e.cw = Math.round(Math.max(30, 64 - threatLv * 5) * diffPace);
        }
      } else if (e.st === 4) {
        if (e.t > 75) {
          e.st = 0;
          e.cw = Math.round(36 * diffPace);
        }
      } else if (e.t > Math.max(18, (42 - 16 * df) * diffPace)) {
        const spd = (5.6 + 2.8 * df) * (isAdv ? 1.08 : 0.94);
        const rawTof = Math.max(8, ad / spd);
        const leadX = this.P.x + 12 + this.P.vx * Math.min(18, rawTof * (isAdv ? 0.72 : 0.42));
        const leadY = this.P.y - 34 + this.P.vy * Math.min(10, rawTof * (isAdv ? 0.35 : 0.18));
        const leadDx = leadX - (e.x + 14);
        const shootDir = Math.sign(leadDx) || sd;
        const aimTof = Math.max(8, Math.abs(leadDx) / spd);
        const aimVy = Math.max(-5.2, Math.min(5.2, (leadY - (e.y - 42)) / aimTof));
        this.EA.push({ x: e.x + 14, y: e.y - 42, vx: shootDir * spd, vy: aimVy, l: 0, kind: 'arrow' });
        if ((isAdv || threatLv >= 2) && (e.comboStep ?? 0) === 0 && ad > 120) {
          // Twin staggered shot on higher Khwans / Advanced
          e.comboStep = 1;
          e.t = Math.max(12, Math.floor((42 - 16 * df) * diffPace * 0.7));
        } else {
          e.st = 0;
          e.comboStep = 0;
          e.cw = Math.round(Math.max(40, 118 - 66 * df) * diffPace);
        }
      }
    } else if (ty === 'b') {
      e.d = sd;
      e.cw--;
      if (e.st === 0) {
        mx(sd * (0.95 + 0.35 * df) * diffMove);
        if (ad < 122 && e.cw <= 0) {
          e.st = 1;
          e.t = 0;
        }
      } else if (e.st === 1) {
        if (e.t > Math.max(26, (80 - 28 * df) * diffPace)) {
          e.st = 2;
          e.t = 0;
        }
      } else if (e.st === 2) {
        if (e.t === 1) {
          this.shk = 8;
          this.damageReactiveProps(e.x + 14 + sd * 50, e.y - 25, 85, 85, 2, 'stone');
          if (ad < 130 && Math.abs(this.P.y - e.y) < 70) this.hurt(sd * 9, threatLv >= 3 ? 3 : 2);
          if (isAdv || threatLv >= 2) {
            const wSpd = (4.6 + 1.2 * df) * (isAdv ? 1.08 : 0.94);
            this.EA.push(
              { x: e.x + 14 + sd * 24, y: e.y - 14, vx: sd * wSpd, vy: 0, l: 0, kind: 'seismic' },
              { x: e.x + 14 - sd * 24, y: e.y - 14, vx: -sd * wSpd, vy: 0, l: 0, kind: 'seismic' }
            );
          }
        }
        if (e.t > 14) {
          e.st = 3;
          e.t = 0;
        }
      } else if (e.t > Math.round(42 * diffPace)) {
        e.st = 0;
        e.cw = Math.round((105 - 58 * df) * diffPace);
      }
    } else if (ty === 'w') {
      e.d = sd;
      e.cw--;
      const hoverBase = getGroundYAt(this.S, e.x + 14) - 120;
      if (e.st === 0) {
        mx((ad < 500 ? sd * (1.6 + 0.45 * df) * diffMove : 0) + Math.sin(this.tick * 0.05 + e.a) * 0.6);
        e.y = hoverBase + Math.sin(this.tick * 0.06 + e.a) * 22;
        if (ad < 210 + 90 * df && e.cw <= 0) {
          e.st = 1;
          e.t = 0;
        }
      } else if (e.st === 1) {
        if (e.t > Math.max(18, (52 - 20 * df) * diffPace)) {
          e.st = 2;
          e.t = 0;
          // At higher Khwans swoop past player to attack from behind!
          e.tx = this.P.x + 12 + (isAdv || threatLv >= 2 ? sd * 62 : 0);
          e.ty2 = this.P.y - 28;
        }
      } else if (e.st === 2) {
        const vx = (e.tx ?? this.P.x) - (e.x + 14);
        const vy = (e.ty2 ?? this.P.y) - (e.y - 30);
        const d = Math.hypot(vx, vy) || 1;
        const swoopSpd = (6.2 + 3.2 * df) * diffMove;
        e.x += (vx / d) * swoopSpd;
        e.y += (vy / d) * swoopSpd;
        if (Math.hypot(this.P.x + 12 - (e.x + 14), this.P.y - this.P.h * 0.56 - (e.y - 30)) < 30) {
          this.hurt(sd * 7, stdEnemyDmg);
        }
        if (d < 14 || e.t > 40) {
          e.st = 3;
          e.t = 0;
        }
      } else {
        e.y += (hoverBase - e.y) * 0.05;
        if (e.t > Math.round(46 * diffPace)) {
          e.st = 0;
          e.cw = Math.round((120 - 65 * df) * diffPace);
        }
      }
      return;
    } else if (ty === 'x') {
      e.d = sd;
      if (e.st === 0) {
        mx(sd * (ad < 320 ? 1.9 + 0.9 * df : 0.9) * diffMove);
        if (ad < 110) {
          e.st = 1;
          e.t = 0;
        }
      } else {
        mx(sd * 1.25 * diffMove);
        if (e.t > Math.max(24, (56 - 20 * df) * diffPace)) {
          this.sp(e.x + 14, e.y - 30, 40, '#ffb347', 9, 30, 0.1, 1);
          this.shk = 12;
          this.hs = 6;
          this.damageReactiveProps(e.x + 14, e.y - 30, 120, 120, 3, 'fire');
          if (ad < 95 && Math.abs(this.P.y - e.y) < 70) this.hurt(sd * 10, eliteEnemyDmg);
          e.dead = 1;
          e.t = 0;
          this.alive--;
        }
      }
    } else if (ty === 'g') {
      e.d = sd;
      e.cw--;
      if (e.st === 0) {
        e.leapY = 0;
        e.comboStep = 0;
        e.cn = 0;
        if (threatLv >= 1 && ad > 60 && ad < 155 && Math.random() < 0.05 && this.tryStartFlankVault(e, sd, ad, threatLv)) {
          return;
        }
        mx(sd * (ad < 370 ? 2.55 + 1.65 * df : 1.25) * diffMove);
        if (ad < 185 && e.cw <= 0) {
          e.st = 1;
          e.t = 0;
          e.cn = 0;
          e.comboStep = 0;
        }
      } else if (e.st === 5) {
        const p = Math.min(1, e.t / 18);
        const ease = p * p * (3 - 2 * p);
        e.x = (e.leapStartX ?? prevX) + ((e.leapTargetX ?? prevX) - (e.leapStartX ?? prevX)) * ease;
        e.x = Math.max(minXBound, Math.min(maxXBound, e.x));
        e.leapY = -Math.sin(p * Math.PI) * 48;
        if (p >= 1) {
          e.leapY = 0;
          e.d = Math.sign(this.P.x + 12 - (e.x + 14)) || -sd;
          e.st = 1;
          e.t = 10;
          e.cn = 0;
        }
        return;
      } else if (e.st === 1) {
        if (e.t > Math.max(10, (22 - 8 * df) * diffPace)) {
          e.st = 2;
          e.t = 0;
          e.cn = 0;
          e.vx2 = sd * (9.6 + 3.4 * df) * (isAdv ? 1.08 : 0.94);
        }
      } else if (e.st === 2) {
        mx(e.vx2 || sd * 9.6);
        if (!e.cn && Math.abs(this.P.x + 12 - (e.x + 14)) < 30 && Math.abs(this.P.y - e.y) < 50) {
          e.cn = 1;
          this.hurt(sd * 9, stdEnemyDmg);
        }
        if (e.t > 16) {
          if ((isAdv || threatLv >= 3) && !e.cn && (e.comboStep ?? 0) === 0 && ad < 190) {
            e.comboStep = 1;
            e.st = 1;
            e.t = 6;
            e.d = sd;
          } else {
            e.st = 3;
            e.t = 0;
            e.comboStep = 0;
          }
        }
      } else {
        if (e.t < 10) mx(-sd * 2.1 * diffMove); // Quick evade step-back
        if (e.t > Math.round(30 * diffPace)) {
          e.st = 0;
          e.cw = Math.round(Math.max(32, 84 - 46 * df) * diffPace);
        }
      }
    } else if (ty === 'c') {
      e.d = sd;
      e.cw--;
      if (e.st === 0) {
        if (
          (isAdv || threatLv >= 1) &&
          this.P.at > 0 &&
          ad < 130 &&
          Math.abs(this.P.y - e.y) < 64 &&
          (e.shieldCd ?? 0) <= 0
        ) {
          e.shieldRaise = 44 + Math.min(20, threatLv * 3);
          e.shieldCd = Math.round(Math.max(54, 120 - threatLv * 8) * diffPace);
        }
        mx(sd * (ad > 130 ? (1.2 + 0.4 * df) * diffMove : -0.38 * diffMove));
        if (ad < 95 && Math.abs(this.P.y - e.y) < 65 && e.cw <= 18 && !(e.shieldRaise && e.shieldRaise > 0)) {
          // Quick tail counter when hero crowds the scorpion
          e.st = 1;
          e.t = 22;
        } else if (
          (isAdv || threatLv >= 2) &&
          ad >= 155 &&
          ad <= 370 &&
          Math.abs(this.P.y - e.y) < 120 &&
          e.cw <= 0 &&
          !(e.shieldRaise && e.shieldRaise > 0)
        ) {
          // Predictive scorpion venom spit
          const spd = (5.4 + 1.6 * df) * (isAdv ? 1.08 : 0.94);
          const rawTof = Math.max(10, ad / spd);
          const leadX = this.P.x + 12 + this.P.vx * Math.min(16, rawTof * (isAdv ? 0.65 : 0.35));
          const leadY = this.P.y - 30 + this.P.vy * Math.min(8, rawTof * 0.2);
          const leadDx = leadX - (e.x + 14 + sd * 14);
          const shootDir = Math.sign(leadDx) || sd;
          const aimTof = Math.max(10, Math.abs(leadDx) / spd);
          this.EA.push({
            x: e.x + 14 + sd * 14,
            y: e.y - 44,
            vx: shootDir * spd,
            vy: Math.max(-4.0, Math.min(4.0, (leadY - (e.y - 44)) / aimTof)),
            l: 0,
            kind: 'venom',
          });
          e.cw = Math.round(Math.max(60, 118 - threatLv * 8) * diffPace);
        } else if (ad < 155 && e.cw <= 0 && !(e.shieldRaise && e.shieldRaise > 0)) {
          e.st = 1;
          e.t = 0;
        }
      } else if (e.st === 1) {
        if (e.t > Math.max(20, (44 - 14 * df) * diffPace)) {
          e.st = 2;
          e.t = 0;
        }
      } else if (e.st === 2) {
        if (e.t === 1 && ad < 165 && Math.abs(this.P.y - e.y) < 70) {
          if (this.P.par > 0) {
            e.st = 4;
            e.t = 0;
            this.hs = 10;
            this.shk = 8;
            this.recordParry();
            this.sp(this.P.x + 12, this.P.y - 34, 22, '#fff3c4', 8, 20, 0, 1);
            this.farr = Math.min(100, this.farr + 20);
          } else {
            this.hurt(sd * 8, eliteEnemyDmg);
          }
        }
        if (e.st === 2 && e.t > 12) {
          e.st = 3;
          e.t = 0;
        }
      } else if (e.st === 4) {
        if (e.t > 80) {
          e.st = 0;
          e.cw = Math.round(56 * diffPace);
        }
      } else if (e.t > Math.round(46 * diffPace)) {
        e.st = 0;
        e.cw = Math.round((104 - 50 * df) * diffPace);
      }
    } else if (ty === 'k') {
      e.d = sd;
      e.cw--;
      if (e.st === 0) {
        e.leapY = 0;
        if (threatLv >= 3 && (e.aiRole === 'flanker' || Math.random() < 0.04) && this.tryStartFlankVault(e, sd, ad, threatLv)) {
          return;
        }
        mx(sd * (ad > 90 ? (1.2 + 0.65 * df) * diffMove : 0));
        if (ad < 115 && e.cw <= 0) {
          e.st = 1;
          e.t = 0;
          e.cn = 0;
          e.comboStep = 0;
        }
      } else if (e.st === 5) {
        const p = Math.min(1, e.t / 22);
        const ease = p * p * (3 - 2 * p);
        e.x = (e.leapStartX ?? prevX) + ((e.leapTargetX ?? prevX) - (e.leapStartX ?? prevX)) * ease;
        e.x = Math.max(minXBound, Math.min(maxXBound, e.x));
        e.leapY = -Math.sin(p * Math.PI) * 52;
        if (p >= 1) {
          e.leapY = 0;
          e.d = Math.sign(this.P.x + 12 - (e.x + 14)) || -sd;
          e.st = 1;
          e.t = 14;
          e.cn = 0;
          e.comboStep = 1;
        }
        return;
      } else if (e.st === 1) {
        if (e.t > Math.max(18, (38 - 10 * df) * diffPace)) {
          e.st = 2;
          e.t = 0;
        }
      } else if (e.st === 2) {
        mx(sd * (5.2 + 1.2 * df) * (isAdv ? 1.08 : 0.94));
        if (!e.cn && Math.abs(this.P.x + 12 - (e.x + 14)) < 40 && Math.abs(this.P.y - e.y) < 60) {
          e.cn = 1;
          if (this.P.par > 0) {
            e.st = 4;
            e.t = 0;
            e.comboStep = 0;
            this.hs = 14;
            this.shk = 10;
            this.recordParry();
            this.sp(this.P.x + 12, this.P.y - 34, 26, '#fff3c4', 8, 22, 0, 1);
            this.farr = Math.min(100, this.farr + 25);
          } else {
            this.hurt(sd * 9, eliteEnemyDmg);
          }
        }
        if (e.st === 2 && e.t > 12) {
          if ((isAdv || threatLv >= 2) && (e.comboStep ?? 0) === 0 && ad < 128) {
            // Double-thrust knight combo
            e.comboStep = 1;
            e.cn = 0;
            e.st = 1;
            e.t = Math.floor(18 * diffPace);
            e.d = sd;
          } else {
            e.st = 3;
            e.t = 0;
            e.comboStep = 0;
          }
        }
      } else if (e.st === 4) {
        if (e.t > 105) {
          e.st = 0;
          e.cw = Math.round(48 * diffPace);
        }
      } else if (e.t > Math.round(38 * diffPace)) {
        e.st = 0;
        e.cw = Math.round((86 - 40 * df) * diffPace);
      }
    } else if (ty === 'm') {
      e.d = sd;
      e.cw--;
      if (e.st === 0) {
        if ((isAdv || threatLv >= 3) && ad < 125 && (e.flankCd ?? 0) <= 0) {
          // Sorcerer shadow-blink behind player!
          const blinkTarget = Math.max(minXBound, Math.min(maxXBound, this.P.x + sd * 150));
          if (
            Math.abs(blinkTarget - e.x) > 70 &&
            this.hasWalkableTerrainAt(blinkTarget + 14) &&
            Math.abs(getGroundYAt(this.S, blinkTarget + 14) - e.y) <= 32 &&
            !this.combatGates.some(
              (cg) => !cg.unlocked && Math.min(e.x, blinkTarget) < cg.x && Math.max(e.x, blinkTarget) + 28 > cg.x
            )
          ) {
            this.sp(e.x + 14, e.y - 40, 16, '#c578ff', 4, 22, 0, 1);
            e.x = blinkTarget;
            e.y = getGroundYAt(this.S, blinkTarget + 14);
            e.flankCd = Math.round(165 * diffPace);
            e.st = 1;
            e.t = 12;
            this.sp(e.x + 14, e.y - 40, 16, '#c578ff', 4, 22, 0, 1);
            return;
          }
        }
        if (ad < 265) mx(-sd * (1.5 + 0.35 * df) * diffMove);
        else if (ad > 440) mx(sd * (1.1 + 0.3 * df) * diffMove);
        if (e.cw <= 0 && ad < 650) {
          e.st = 1;
          e.t = 0;
        }
      } else if (e.t > Math.max(22, (46 - 16 * df) * diffPace)) {
        const dy = this.P.y - 34 - (e.y - 50);
        const tof = Math.max(12, ad / 3.4);
        const orbVy = Math.max(-2.6, Math.min(2.6, dy / tof));
        const orbSpd = (2.8 + 0.7 * df) * (isAdv ? 1.08 : 0.94);
        this.EA.push({
          x: e.x + 14,
          y: e.y - 50,
          vx: sd * orbSpd,
          vy: orbVy,
          hm: 1,
          l: 0,
          kind: 'void_orb',
        });
        if ((isAdv && threatLv >= 2) || threatLv >= 4) {
          this.EA.push({
            x: e.x + 14,
            y: e.y - 56,
            vx: sd * orbSpd * 0.94,
            vy: orbVy - 1.15,
            hm: 1,
            l: 0,
            kind: 'void_orb',
          });
        }
        e.st = 0;
        e.cw = Math.round(Math.max(54, 145 - 72 * df) * diffPace);
      }
    }
    this.syncEnemyGround(e, prevX);
  }

  private loop(t: number): void {
    if (this.destroyed) return;
    this.renderTick++;
    let timeScale = 1;
    let effectiveZoom = this.zoom;

    if (this.bossVictory?.active && !this.paused) {
      const bv = this.bossVictory;
      bv.elapsed++;
      const el = bv.elapsed;
      const dur = bv.duration;

      if (el < 24) {
        timeScale = 0.14;
      } else if (el < 116) {
        timeScale = 0.24;
      } else {
        const ramp = Math.min(1, (el - 116) / Math.max(1, dur - 116));
        timeScale = 0.24 + 0.76 * (ramp * ramp * (3 - 2 * ramp));
      }

      // Signature multi-wave seismic rumble & staggered ancient shockwaves
      const tremor =
        el < 26
          ? 12
          : el < 95
            ? 4.6 + Math.abs(Math.sin(el * 0.35)) * 3.5
            : Math.max(0, 4 * (1 - (el - 95) / (dur - 95)));
      this.shk = Math.max(this.shk, tremor);

      if (el === 32) {
        this.spawnShockwave(bv.x, bv.y - 105, 420, '#fff2b0', 52, 6);
        this.sp(bv.x, bv.y - 95, 36, '#ffe27a', 9, 38, -0.03, 1);
        soundEngine.sfx('surge');
        this.shk = Math.max(this.shk, 14);
      } else if (el === 72) {
        this.spawnShockwave(bv.x, bv.y - 95, 480, '#7fe8ff', 48, 5);
        this.sp(bv.x, bv.y - 95, 34, '#9ceeff', 8, 36, -0.04, 1);
        soundEngine.sfx('bell');
        this.shk = Math.max(this.shk, 11);
      }

      if (el % 4 === 0 && el < 130) {
        this.sp(
          bv.x + (Math.random() - 0.5) * 90,
          bv.y - 30 - Math.random() * 140,
          2,
          el % 8 === 0 ? '#ffe99c' : '#7fe8ff',
          2.6,
          34,
          -0.06,
          1
        );
      }

      const zBoost = Math.sin(Math.min(1, el / dur) * Math.PI) * 0.16;
      effectiveZoom = Math.min(1.75, this.zoom + zBoost);

      if (el >= dur) {
        this.bossVictory = null;
      }
    }

    const rawDelta =
      Number.isFinite(t) && this.lastTime > 0 ? Math.max(0, Math.min(100, t - this.lastTime)) : 16.67;
    if (rawDelta > 0 && rawDelta < 85 && !this.paused) {
      this.frameMsAvg = this.frameMsAvg * 0.92 + rawDelta * 0.08;
      if (this.frameMsAvg > 24.5) {
        this.adaptivePerfScale = Math.max(0.55, this.adaptivePerfScale - 0.03);
      } else if (this.frameMsAvg < 18.5 && this.adaptivePerfScale < 1) {
        this.adaptivePerfScale = Math.min(1, this.adaptivePerfScale + 0.02);
      }
    }
    this.acc += rawDelta * timeScale;
    this.lastTime = Number.isFinite(t) ? t : performance.now();
    let stepped = false;
    let substeps = 0;
    while (this.acc >= 16.67 && substeps < 4) {
      if (!this.paused) {
        try {
          this.step();
          stepped = true;
        } catch {
          // Recover cleanly if a transient entity update throws
        }
      }
      this.pr = {};
      this.acc -= 16.67;
      substeps++;
    }
    if (this.acc > 66.68) {
      this.acc = 66.68;
    }

    if (stepped && (this.tick % 10 === 0 || (this.comboCount >= 2 && this.tick % 3 === 0))) {
      this.emitHud();
    }

    const renderAlpha = this.paused ? 1 : Math.max(0, Math.min(1, this.acc / 16.67));
    const renderCamX =
      this.prevStepCamX + (this.cam - this.prevStepCamX) * renderAlpha;
    const renderCamY =
      this.prevStepCamY + (this.camY - this.prevStepCamY) * renderAlpha;

    const maxCamX = Math.max(1, this.LEN - W);
    const instVelX = renderCamX - this.prevCam;
    this.prevCam = renderCamX;
    this.camVelX = instVelX;
    this.camSmoothVelX += (instVelX - this.camSmoothVelX) * 0.22;

    const blueprint = KHAN_TILE_BLUEPRINTS[this.LV] ?? KHAN_TILE_BLUEPRINTS[0];
    const parallaxState: ParallaxSceneState = {
      levelIndex: this.LV,
      levelLength: this.LEN,
      maxCamX,
      camX: renderCamX,
      camY: renderCamY,
      camRatio: Math.max(0, Math.min(1, renderCamX / maxCamX)),
      camVelX: this.camSmoothVelX,
      playerVelX: this.P?.vx ?? 0,
      renderAlpha,
      horizonRatio: blueprint.horizonRatio,
      tileLoopFactor: Math.max(1, this.LEN / 7800),
      isArena: this.gameMode === 'arena',
    };

    try {
      this.renderer.render({
      phase: this.phase,
      gameMode: this.gameMode,
      arena: this.getArenaHudState(),
      timeAttack: this.getTimeAttackHudState(),
      lv: this.LV,
      tick: this.tick,
      renderTick: this.renderTick,
      cam: renderCamX,
      camY: renderCamY,
      zoom: effectiveZoom,
      shk: this.shk,
      shkX: this.shkX,
      shkY: this.shkY,
      shkPhase: this.shkPhase,
      alive: this.alive,
      total: this.total,
      inv: this.inv,
      farr: this.farr,
      ban: this.ban,
      bnT: this.bnT,
      bnS: this.bnS,
      introT: this.introT,
      introTimeSec: this.introTimeSec,
      introF: this.introF,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      heroMood: this.computeHeroMood(),
      rewinding: this.rewinding,
      passThroughTicks: this.passThroughTicks,
      passThroughKind: this.passThroughKind,
      nearbyId: this.nearbyInteraction?.id ?? null,
      endingId: this.META.achievedEnding,
      weaponTier: this.META.weaponTier,
      maceTier: this.META.maceTier,
      bowTier: this.META.bowTier,
      maxArrows: this.getMaxArrows(),
      equippedSwordStyle: this.META.equippedSwordStyle,
      maxHp: this.getMaxHp(),
      heroLevel: this.META.heroLevel,
      xp: this.META.xp,
      xpToNext: getXpForNextLevel(this.META.heroLevel),
      score: this.META.score ?? 0,
      dashCooldownRatio: Math.max(
        0,
        Math.min(
          1,
          (this.P?.dcd ?? 0) /
            Math.max(
              1,
              getEffectiveDashCooldown(
                normalizeStageUpgrades(this.META.stageUpgrades).dash,
                this.getSkillBonuses().dashCdReduction
              )
            )
        )
      ),
      bowAiming: this.bowAiming,
      bowAimAngle: this.bowAiming ? this.bowAimAngle : this.bowLastShotAngle,
      bowAimWorldX: this.bowAimWorldX,
      bowAimWorldY: this.bowAimWorldY,
      bowSpeed: 15 + getBowTierByLevel(this.META.bowTier).speedBonus + this.getSkillBonuses().bowSpeedBonus,
      P: this.P,
      E: this.E,
      npcs: this.npcs,
      relics: this.relics,
      worldShards: this.worldShards,
      secretChests: this.secretChests,
      secretProximity: this.secretProximity,
      breakableWalls: this.breakableWalls,
      debris: this.debris,
      collapsibleColumns: this.collapsibleColumns,
      customHero: this.customHero,
      puzzleGate: this.puzzleGate,
      combatGates: this.combatGates,
      wallFlames: this.wallFlames,
      flameWheels: this.flameWheels,
      groundBlades: this.groundBlades,
      crumblingPlatforms: this.crumblingPlatforms,
      wallDarts: this.wallDarts,
      reactiveProps: this.reactiveProps,
      weatherParticles: this.Q.weather !== 0 ? this.weather.getParticles() : [],
      weatherBiome: this.weather.getBiome(),
      weatherWind: this.weather.getWindX(),
      weatherGust: this.weather.getGustStrength(),
      weatherIntensity: this.weather.getIntensity(),
      weatherLightning: this.weather.getLightningFlash(),
      trialEvent: this.trialEvent,
      bossVictory: this.bossVictory,
      shockwaves: this.shockwaves,
      storyBeams: this.storyBeams,
      worldLightOrbs: this.worldLightOrbs,
      simurghWaves: this.simurghWaves,
      lightningHazards: this.lightningHazards,
      torches: this.torches,
      S: this.S,
      spikes: this.spikes,
      tr: this.tr,
      gh: this.gh,
      Pt: this.Pt,
      Rk: this.Rk,
      WV: this.WV,
      AR: this.AR,
      EA: this.EA,
      Orb: this.Orb,
      CH: this.CH,
      Fx: this.Fx,
      AB: this.AB,
      DR: this.DR,
      WF: this.WF,
      SV: this.SV,
      ropes: this.ropes,
      pipes: this.pipes,
      ladders: this.ladders,
      quivers: this.quivers,
      discoveredSteles: this.discoveredSet,
      okToExit: this.okToExit(),
      Q: this.Q,
      parallaxState,
      introSubtitle: soundEngine.getCurrentSubtitle().text,
      introSubtitleState: soundEngine.getCurrentSubtitle(),
      isCompactHud:
        this.compactHud ||
        this.renderer.getViewWidth() !== W ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth <= 1024),
      hudTopInset: this.hudTopInset,
      debugHitboxes: this.debugHitboxes,
      debugInfo: this.debugHitboxes
        ? {
            prevValidPos: this.prevValidPos,
            lastSafePos: this.lastSafePos,
            embedded:
              this.isAABBEmbedded(this.P.x, this.P.y, this.P.w, this.P.h) ||
              this.hasInternalWallIntrusion(this.P.x, this.P.y, this.P.w, this.P.h),
            stuckFrames: this.stuckFrames,
            snapCount: this.debugSnapCount,
            lastSnapTick: this.debugLastSnapTick,
            lastSnapFrom: this.debugLastSnapFrom,
            lastSnapTo: this.debugLastSnapTo,
            lastSnapReason: this.debugLastSnapReason,
          }
        : undefined,
      onIntroBeat: (text, speaker, key) => {
        if (!this.introSaid[key]) {
          this.introSaid[key] = 1;
          const beats = getLocalizedIntroBeats(this.Q.lang ?? getLanguage());
          const idx = beats.findIndex((b) => String(b.start) === key);
          const beat = idx >= 0 ? beats[idx] : null;
          const targetDurationMs = beat ? Math.round((beat.end - beat.start) * 1000) : undefined;
          soundEngine.say(text, speaker, false, targetDurationMs ? { targetDurationMs } : undefined);
          if (idx >= 0 && beats[idx + 1]) {
            soundEngine.prefetch(beats[idx + 1].text, beats[idx + 1].speaker);
          }
        }
      },
      onIntroFlash: (x, y) => {
        if (!this.introF) {
          this.introF = 1;
          this.sp(x, y, 60, '#ffe27a', 10, 40, 0.05, 1);
        }
      },
      onIntroCue: (cue) => {
        if (!this.introCued[cue]) {
          this.introCued[cue] = 1;
          soundEngine.sfx(cue);
        }
      },
    });
    } catch {
      // Recover cleanly on transient frame render error
    }

    this.fpsCount++;
    if (t - this.fpsTime > 500) {
      const txt = this.Q.fps ? `${Math.round((this.fpsCount * 1000) / (t - this.fpsTime))} FPS` : '';
      this.fpsListeners.forEach((fn) => fn(txt));
      this.fpsCount = 0;
      this.fpsTime = t;
    }

    if (!this.destroyed) {
      this.rafId = requestAnimationFrame((nt) => this.loop(nt));
    }
  }

  public destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('blur', this.blurHandler);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointerdown', this.pointerDownHandler);
    this.canvas.removeEventListener('pointermove', this.pointerMoveHandler);
    window.removeEventListener('pointerup', this.pointerUpHandler);
    this.canvas.removeEventListener('wheel', this.wheelHandler);
    this.canvas.removeEventListener('contextmenu', this.contextMenuHandler);
    this.renderer.destroy();
  }
}
