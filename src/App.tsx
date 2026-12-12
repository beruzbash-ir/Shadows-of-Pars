import { type CSSProperties, type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Menu,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AchievementsModal } from './components/AchievementsModal';
import { AchievementToast } from './components/AchievementToast';
import { AD_CREATIVES, AdInterstitialModal } from './components/AdInterstitialModal';
import { AdminBackendModal } from './components/AdminBackendModal';
import { ArenaLeaderboardModal } from './components/ArenaLeaderboardModal';
import { AtlasModal } from './components/AtlasModal';
import { BiomeWeatherOverlay } from './components/BiomeWeatherOverlay';
import { ComboHud } from './components/ComboHud';
import { CompanionsModal } from './components/CompanionsModal';
import { CustomHeroModal } from './components/CustomHeroModal';
import {
  DestinyScrollCompactStrip,
  DestinyScrollModal,
} from './components/DestinyScrollWidget';
import { DialogueOverlay } from './components/DialogueOverlay';
import { EndingCinemaOverlay } from './components/EndingCinemaOverlay';
import { ForgeModal } from './components/ForgeModal';
import { FountainCutsceneOverlay } from './components/FountainCutsceneOverlay';
import { InventoryModal } from './components/InventoryModal';
import { MainMenuOverlay } from './components/MainMenuOverlay';
import { MobileMainMenu } from './components/MobileMainMenu';
import { SecretRelicModal } from './components/SecretRelicModal';
import { SettingsModal } from './components/SettingsModal';
import { SkillTreeModal } from './components/SkillTreeModal';
import { StageUpgradeModal } from './components/StageUpgradeModal';
import { StocksMenu } from './components/StocksMenu';
import { SubtitleBar } from './components/SubtitleBar';
import { ThirdPersonPuzzleView } from './components/ThirdPersonPuzzleView';
import { ThreeDShowcaseModal, type ShowcaseMode } from './components/ThreeDShowcaseModal';
import { TimeAttackModal } from './components/TimeAttackModal';
import { TopBar } from './components/TopBar';
import { TouchControls } from './components/TouchControls';
import { ACHIEVEMENTS } from './game/achievements';
import { soundEngine } from './game/audio';
import { getBiomeUiTheme } from './game/biomeThemes';
import { DEFAULT_TRUST, SIDE_QUESTS } from './game/characters';
import { loadSavedCustomHero, saveCustomHero } from './game/customHero';
import { ShadowsGameEngine } from './game/engine';
import type {
  AchievementUnlockEvent,
  CustomHeroProfile,
  GameSettings,
  HudSnapshot,
  MetaProgress,
  QualityPresetId,
  SaveGameSummary,
  SubtitleState,
} from './game/types';
import { DEFAULT_STAGE_UPGRADES } from './game/upgrades';
import {
  getBowTierByLevel,
  getEffectiveWeaponConfig,
  getMaceTierByLevel,
  getXpForNextLevel,
} from './game/weapons';
import {
  DEFAULT_RUNTIME_CONFIG,
  subscribeActiveAds,
  subscribeActiveAnnouncements,
  subscribeRuntimeConfig,
  type AdRecord,
  type AnnouncementRecord,
  type RuntimeConfigRecord,
} from './services/adsService';
import { subscribeAuth } from './services/arenaLeaderboard';
import {
  formatNumber,
  getLanguage,
  getLocalizedBowTier,
  getLocalizedMaceTier,
  getLocalizedSideQuest,
  getLocalizedWeaponTier,
  setLanguage,
  useLanguage,
} from './i18n';
import {
  checkUserAdminAccess,
  syncCurrentUserProfile,
  type AdminAccessStatus,
} from './services/userProfiles';

type ActiveModal =
  | 'stocks'
  | 'inventory'
  | 'destiny'
  | 'atlas'
  | 'arena'
  | 'timeattack'
  | 'companions'
  | 'forge'
  | 'skills'
  | 'stage-upgrade'
  | 'three3d'
  | 'achievements'
  | 'settings'
  | 'custom-hero'
  | 'admin'
  | null;

const INITIAL_HUD: HudSnapshot = {
  phase: 'start',
  gameMode: 'campaign',
  arena: {
    wave: 1,
    score: 0,
    kills: 0,
    maxCombo: 0,
    biomeIndex: 0,
    biomeName: 'تخت جمشید',
    waveState: 'combat',
    waveCooldownSec: 0,
    enemiesRemaining: 0,
    elapsedSec: 0,
    khansCleared: 0,
    weaponName: 'شمشیر آهنین',
  },
  timeAttack: {
    levelIndex: 0,
    levelName: 'تخت جمشید',
    elapsedMs: 0,
    deaths: 0,
    kills: 0,
    finished: false,
    bestMs: null,
    isNewRecord: false,
    weaponName: 'شمشیر آهنین',
  },
  levelIndex: 0,
  levelName: 'تخت جمشید',
  levelSub: 'تالار صد ستون',
  hp: 5,
  maxHp: 5,
  farr: 100,
  energy: 0,
  surgeActive: false,
  arrows: 5,
  maxArrows: 5,
  aliveEnemies: 0,
  totalEnemies: 0,
  weapon: 0,
  comboCount: 0,
  comboTimer: 0,
  abilities: {},
  canContinue: false,
  progressPct: 0,
  heroMood: 'calm',
  nearbyInteraction: null,
  activeDialogue: null,
  dialogueState: 'IDLE',
  isDialogueUiLocked: false,
  trust: { ...DEFAULT_TRUST },
  questStatus: {},
  questProgress: {},
  activeBlessings: [],
  storyFlags: [],
  choiceHistory: [],
  alignment: { honor: 0, wisdom: 0, fury: 0 },
  achievedEnding: null,
  shards: 0,
  weaponTier: 0,
  maceTier: 0,
  bowTier: 0,
  quiverTier: 0,
  equippedSwordStyle: 'iron',
  xp: 0,
  xpToNext: getXpForNextLevel(1),
  skillXp: 0,
  score: 0,
  unlockedSkills: [],
  heroLevel: 1,
  heroAttackBonus: 0,
  dashCooldownRatio: 0,
  airDashReady: true,
  zoom: 1,
  activePuzzleLevel: null,
  solvedPuzzles: [],
  activeSecretRelic: null,
  activeFountainCutscene: null,
  secretProximity: 0,
  secretHintLabel: null,
  collectedSecretRelics: [],
  lightOrbs: 0,
  stageUpgrades: { ...DEFAULT_STAGE_UPGRADES },
  pendingStageClear: null,
  difficulty: 'beginner',
};

const INITIAL_META: MetaProgress = {
  maxLV: 0,
  abilities: {},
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
};

const INITIAL_SUBTITLE: SubtitleState = {
  text: '',
  speaker: 'narrator',
  speakerLabel: '',
  isSpeaking: false,
};

const INITIAL_SETTINGS: GameSettings = {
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
  touchMode: 'auto',
  weather: 1,
  once: 0,
  fps: 0,
  hudHealthOpacity: 1,
  hudHealthPos: 'top-left',
  hudBowOpacity: 1,
  hudBowPos: 'top-left',
  musicSource: 'auto',
  difficulty: 'beginner',
  lang: getLanguage(),
  lightingMode: 'auto_progress',
  postProcess: 1,
  bloomIntensity: 0.85,
  chromaticIntensity: 0.35,
  grainIntensity: 0.5,
};

const INITIAL_SAVE_SUMMARY: SaveGameSummary = {
  exists: false,
  levelIndex: 0,
  levelName: 'تخت جمشید',
  progressPct: 0,
  savedAt: null,
  shards: 0,
  weaponTier: 0,
  heroLevel: 1,
};

type ScreenOrientationKind = 'portrait' | 'landscape';

interface ViewportMetrics {
  width: number;
  height: number;
  isCoarsePointer: boolean;
  orientation: ScreenOrientationKind;
  aspectRatio: number;
}

function detectOrientation(width: number, height: number): ScreenOrientationKind {
  if (typeof window === 'undefined') {
    return width >= height ? 'landscape' : 'portrait';
  }
  if (width !== height) {
    return width > height ? 'landscape' : 'portrait';
  }
  const screenType = window.screen?.orientation?.type;
  if (screenType?.startsWith('portrait')) return 'portrait';
  if (screenType?.startsWith('landscape')) return 'landscape';
  if (window.matchMedia?.('(orientation: portrait)').matches) return 'portrait';
  return 'landscape';
}

function readViewportMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isCoarsePointer: false,
      orientation: 'landscape',
      aspectRatio: 1280 / 720,
    };
  }
  const vv = window.visualViewport;
  const width = Math.max(1, Math.round(vv?.width ?? window.innerWidth));
  const height = Math.max(1, Math.round(vv?.height ?? window.innerHeight));
  const coarse =
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const orientation = detectOrientation(width, height);
  return {
    width,
    height,
    isCoarsePointer: coarse,
    orientation,
    aspectRatio: width / height,
  };
}

/**
 * Custom hook that monitors device orientation & viewport geometry changes
 * and directly updates <canvas> aspect ratio & DPR dimensions before invoking engine resize.
 */
function useOrientationCanvasSync(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  engineRef: RefObject<ShadowsGameEngine | null>
): ViewportMetrics {
  const [viewport, setViewport] = useState<ViewportMetrics>(readViewportMetrics);
  const prevOrientationRef = useRef<ScreenOrientationKind>(viewport.orientation);

  const syncCanvasAspectRatio = useCallback(
    (_metrics: ViewportMetrics) => {
      const canvas = canvasRef.current;
      if (canvas && canvas.style.aspectRatio) {
        canvas.style.aspectRatio = '';
      }
      engineRef.current?.handleResize();
    },
    [canvasRef, engineRef]
  );

  useEffect(() => {
    let rafA = 0;
    let rafB = 0;
    let settleTimerA: number | null = null;
    let settleTimerB: number | null = null;

    const clearPending = () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      if (settleTimerA !== null) window.clearTimeout(settleTimerA);
      if (settleTimerB !== null) window.clearTimeout(settleTimerB);
      settleTimerA = null;
      settleTimerB = null;
    };

    const handleGeometryUpdate = () => {
      const next = readViewportMetrics();
      const orientationFlipped = next.orientation !== prevOrientationRef.current;
      prevOrientationRef.current = next.orientation;
      setViewport(next);

      clearPending();
      rafA = requestAnimationFrame(() => {
        syncCanvasAspectRatio(next);
        if (orientationFlipped) {
          rafB = requestAnimationFrame(() => syncCanvasAspectRatio(readViewportMetrics()));
        }
      });

      if (orientationFlipped) {
        settleTimerA = window.setTimeout(() => {
          const settled = readViewportMetrics();
          setViewport(settled);
          syncCanvasAspectRatio(settled);
        }, 100);
        settleTimerB = window.setTimeout(() => {
          const settled = readViewportMetrics();
          setViewport(settled);
          syncCanvasAspectRatio(settled);
        }, 260);
      }
    };

    const orientationQuery = window.matchMedia?.('(orientation: portrait)') ?? null;
    const screenOrientation = window.screen?.orientation ?? null;
    const visualViewport = window.visualViewport ?? null;

    window.addEventListener('resize', handleGeometryUpdate);
    window.addEventListener('orientationchange', handleGeometryUpdate);
    visualViewport?.addEventListener('resize', handleGeometryUpdate);
    screenOrientation?.addEventListener?.('change', handleGeometryUpdate);
    if (orientationQuery) {
      if (typeof orientationQuery.addEventListener === 'function') {
        orientationQuery.addEventListener('change', handleGeometryUpdate);
      } else if (typeof orientationQuery.addListener === 'function') {
        orientationQuery.addListener(handleGeometryUpdate);
      }
    }

    return () => {
      clearPending();
      window.removeEventListener('resize', handleGeometryUpdate);
      window.removeEventListener('orientationchange', handleGeometryUpdate);
      visualViewport?.removeEventListener('resize', handleGeometryUpdate);
      screenOrientation?.removeEventListener?.('change', handleGeometryUpdate);
      if (orientationQuery) {
        if (typeof orientationQuery.removeEventListener === 'function') {
          orientationQuery.removeEventListener('change', handleGeometryUpdate);
        } else if (typeof orientationQuery.removeListener === 'function') {
          orientationQuery.removeListener(handleGeometryUpdate);
        }
      }
    };
  }, [syncCanvasAspectRatio]);

  return viewport;
}

export default function App() {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ShadowsGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [meta, setMeta] = useState<MetaProgress>(INITIAL_META);
  const [settings, setSettings] = useState<GameSettings>(INITIAL_SETTINGS);
  const [subtitle, setSubtitle] = useState<SubtitleState>(INITIAL_SUBTITLE);
  const [paused, setPaused] = useState(false);
  const [fpsText, setFpsText] = useState('');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [customHero, setCustomHero] = useState<CustomHeroProfile | null>(() => loadSavedCustomHero());
  const [showcaseMode, setShowcaseMode] = useState<ShowcaseMode>('characters');
  const [achievementQueue, setAchievementQueue] = useState<AchievementUnlockEvent[]>([]);
  const [saveSummary, setSaveSummary] = useState<SaveGameSummary>(INITIAL_SAVE_SUMMARY);
  const [selectedArenaBiome, setSelectedArenaBiome] = useState<number>(0);
  const [selectedTimeAttackLevel, setSelectedTimeAttackLevel] = useState<number>(0);
  const [adGate, setAdGate] = useState<{ open: boolean; mode: 'restart' | 'continue'; spotIndex: number }>({
    open: false,
    mode: 'restart',
    spotIndex: 0,
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const authUserRef = useRef<User | null>(null);
  const [adminAccess, setAdminAccess] = useState<AdminAccessStatus>({
    isAdmin: false,
    isSuperAdmin: false,
  });
  const [dynamicAds, setDynamicAds] = useState<AdRecord[]>([]);
  const [activeAnnouncements, setActiveAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfigRecord>(DEFAULT_RUNTIME_CONFIG);
  const runtimeConfigRef = useRef<RuntimeConfigRecord>(DEFAULT_RUNTIME_CONFIG);
  const dynamicAdsCountRef = useRef<number>(AD_CREATIVES.length);
  const metaRef = useRef<MetaProgress>(INITIAL_META);

  const viewport = useOrientationCanvasSync(canvasRef, engineRef);
  const [seenTouchEvent, setSeenTouchEvent] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [isStageFullscreen, setIsStageFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState<string | null>(null);
  const fullscreenNoticeTimerRef = useRef<number | null>(null);
  const fullscreenBusyRef = useRef(false);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [startHeroSettled, setStartHeroSettled] = useState(false);
  const [levelTransition, setLevelTransition] = useState<{
    phase: 'idle' | 'out' | 'in';
    label?: string;
  }>({ phase: 'idle' });
  const transitionTimersRef = useRef<number[]>([]);
  const transitionActiveRef = useRef(false);

  const clearTransitionTimers = useCallback(() => {
    for (const tid of transitionTimersRef.current) {
      window.clearTimeout(tid);
    }
    transitionTimersRef.current = [];
  }, []);

  const runLevelTransition = useCallback(
    (commit: () => void, label?: string) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        commit();
        return;
      }
      if (transitionActiveRef.current) return;
      clearTransitionTimers();
      transitionActiveRef.current = true;
      setLevelTransition({ phase: 'out', label });

      const tSwap = window.setTimeout(() => {
        try {
          commit();
        } finally {
          const tFadeIn = window.setTimeout(() => {
            setLevelTransition((prev) => ({ phase: 'in', label: prev.label }));
            const tDone = window.setTimeout(() => {
              transitionActiveRef.current = false;
              setLevelTransition({ phase: 'idle' });
            }, 520);
            transitionTimersRef.current.push(tDone);
          }, 120);
          transitionTimersRef.current.push(tFadeIn);
        }
      }, 460);

      transitionTimersRef.current.push(tSwap);
    },
    [clearTransitionTimers]
  );

  const handleStartSettled = useCallback(() => {
    setStartHeroSettled(true);
  }, []);

  useEffect(() => {
    if (hud.phase === 'start') {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      setStartHeroSettled(Boolean(reduced));
    }
  }, [hud.phase]);

  useEffect(() => {
    const updateFullscreen = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
      const active = Boolean(fsEl);
      setIsBrowserFullscreen(active);
      if (active) {
        setIsStageFullscreen(false);
        setFullscreenNotice(null);
      }
      requestAnimationFrame(() => engineRef.current?.handleResize());
      window.setTimeout(() => engineRef.current?.handleResize(), 120);
    };
    const handleFullscreenError = () => {
      setIsBrowserFullscreen(false);
      requestAnimationFrame(() => engineRef.current?.handleResize());
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setSeenTouchEvent(true);
      }
    };
    const onTouchStart = () => {
      setSeenTouchEvent(true);
    };

    document.addEventListener('fullscreenchange', updateFullscreen);
    document.addEventListener('webkitfullscreenchange', updateFullscreen);
    document.addEventListener('fullscreenerror', handleFullscreenError);
    document.addEventListener('webkitfullscreenerror', handleFullscreenError);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });

    return () => {
      document.removeEventListener('fullscreenchange', updateFullscreen);
      document.removeEventListener('webkitfullscreenchange', updateFullscreen);
      document.removeEventListener('fullscreenerror', handleFullscreenError);
      document.removeEventListener('webkitfullscreenerror', handleFullscreenError);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('touchstart', onTouchStart);
      if (fullscreenNoticeTimerRef.current !== null) {
        window.clearTimeout(fullscreenNoticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ShadowsGameEngine(canvas);
    engine.setTransitionRunner(runLevelTransition);
    engineRef.current = engine;
    const savedCustomHero = loadSavedCustomHero();
    if (savedCustomHero) {
      engine.setCustomHero(savedCustomHero);
    }
    const loadedSettings = engine.getSettings();
    if (loadedSettings.lang && loadedSettings.lang !== getLanguage()) {
      setLanguage(loadedSettings.lang);
    }
    setSettings(loadedSettings);
    setMeta(engine.getMeta());
    setHud(engine.getHudSnapshot());
    setSaveSummary(engine.getSaveSummary());

    let lastPendingStageKey: string | null = null;
    const offHud = engine.onHud((snap) => {
      setHud(snap);
      setSaveSummary(engine.getSaveSummary());
      const nextKey = snap.pendingStageClear
        ? `${snap.pendingStageClear.completedLevel}:${snap.pendingStageClear.nextLevel}`
        : null;
      if (nextKey && nextKey !== lastPendingStageKey) {
        setActiveModal('stage-upgrade');
      }
      lastPendingStageKey = nextKey;
    });
    const offMeta = engine.onMeta((m) => setMeta(m));
    const offFps = engine.onFps((txt) => setFpsText(txt));
    const offPause = engine.onPauseChange((p) => {
      setPaused(p);
      if (!p) {
        setActiveModal(null);
      } else {
        setSaveSummary(engine.getSaveSummary());
        const pending = engine.getHudSnapshot().pendingStageClear;
        if (pending) {
          setActiveModal('stage-upgrade');
        } else {
          setActiveModal((prev) => prev ?? 'settings');
        }
      }
    });
    const offAch = engine.onAchievementUnlock((ev) => {
      setAchievementQueue((prev) => [...prev, ev]);
    });
    const offAd = engine.onAdGateRequest(() => {
      if (!runtimeConfigRef.current.adsEnabled) {
        engine.completeAdAction(engine.getSaveSummary().exists ? 'continue' : 'restart');
        return;
      }
      const adPoolCount = Math.max(1, dynamicAdsCountRef.current);
      setActiveModal(null);
      setAdGate((prev) =>
        prev.open
          ? prev
          : {
              open: true,
              mode: engine.getSaveSummary().exists ? 'continue' : 'restart',
              spotIndex: (prev.spotIndex + 1) % adPoolCount,
            }
      );
    });
    const offSub = soundEngine.onSubtitle((sub) => setSubtitle(sub));

    return () => {
      clearTransitionTimers();
      transitionActiveRef.current = false;
      engine.setTransitionRunner(null);
      offHud();
      offMeta();
      offFps();
      offPause();
      offAch();
      offAd();
      offSub();
      engine.destroy();
      engineRef.current = null;
    };
  }, [runLevelTransition, clearTransitionTimers]);

  useEffect(() => {
    metaRef.current = meta;
  }, [meta]);

  useEffect(() => {
    runtimeConfigRef.current = runtimeConfig;
  }, [runtimeConfig]);

  useEffect(() => {
    dynamicAdsCountRef.current = dynamicAds.length || AD_CREATIVES.length;
  }, [dynamicAds.length]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if ((engine.getSettings().lang ?? 'fa') !== lang) {
      engine.updateSettings({ lang });
    }
    setSettings(engine.getSettings());
    setHud(engine.getHudSnapshot());
    setSaveSummary(engine.getSaveSummary());
  }, [lang]);

  const refreshAdminAndProfile = useCallback(async (userOverride?: User | null) => {
    const targetUser = userOverride !== undefined ? userOverride : authUserRef.current;
    if (!targetUser) {
      setAdminAccess({ isAdmin: false, isSuperAdmin: false });
      return;
    }
    try {
      const access = await checkUserAdminAccess(targetUser, { ignoreOffline: true });
      setAdminAccess(access);
    } catch {
      setAdminAccess({ isAdmin: false, isSuperAdmin: false });
    }
    try {
      const m = metaRef.current;
      await syncCurrentUserProfile(
        {
          heroLevel: m.heroLevel,
          maxKhan: m.maxLV,
          shards: m.shards,
          totalScore: m.score ?? 0,
        },
        { ignoreOffline: true }
      );
    } catch {
      // Non-fatal sync ignore
    }
  }, []);

  useEffect(() => {
    const unsubAuth = subscribeAuth((u) => {
      authUserRef.current = u;
      setAuthUser(u);
      void refreshAdminAndProfile(u);
    });
    const unsubAds = subscribeActiveAds(
      (list) => setDynamicAds(list),
      () => {}
    );
    const unsubAnn = subscribeActiveAnnouncements(
      (list) => setActiveAnnouncements(list),
      () => {}
    );
    const unsubCfg = subscribeRuntimeConfig(
      (cfg) => setRuntimeConfig(cfg),
      () => {}
    );

    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      setActiveModal('admin');
      engineRef.current?.setPaused(true);
    }

    return () => {
      unsubAuth();
      unsubAds();
      unsubAnn();
      unsubCfg();
    };
  }, [refreshAdminAndProfile]);

  const hasTouch = viewport.isCoarsePointer || seenTouchEvent;
  const touchVisible =
    settings.touchMode === 'on' || (settings.touchMode !== 'off' && hasTouch);
  const isFullscreen = isBrowserFullscreen || isStageFullscreen;
  const isMobileMode =
    hasTouch ||
    viewport.width <= 920 ||
    (viewport.height <= 540 && viewport.width <= 960);
  const isRotatedLandscape = isMobileMode && viewport.orientation === 'portrait';
  const isCompactLandscape = viewport.width > viewport.height && viewport.height <= 560;
  const isImmersive = isMobileMode || isFullscreen || isCompactLandscape;
  const isMobileViewport = isMobileMode;

  useEffect(() => {
    engineRef.current?.setCompactHud(isMobileMode || isImmersive);
  }, [isMobileMode, isImmersive]);

  useEffect(() => {
    if (hasTouch && hud.phase === 'play') {
      const orientationApi = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
        | undefined;
      orientationApi?.lock?.('landscape').catch(() => {});
    }
  }, [hasTouch, hud.phase]);

  useEffect(() => {
    if (isMobileMode) {
      if (hud.phase === 'start') {
        engineRef.current?.setHudTopInset(0);
        return;
      }
      const landscapeH = isRotatedLandscape ? viewport.width : viewport.height;
      const clientH = canvasRef.current?.clientHeight || landscapeH || 560;
      const logicalInset = Math.max(30, Math.min(48, Math.round(34 * (560 / Math.max(240, clientH)))));
      engineRef.current?.setHudTopInset(logicalInset);
      return;
    }
    if (!isFullscreen) {
      engineRef.current?.setHudTopInset(0);
      return;
    }
    const clientH = canvasRef.current?.clientHeight || viewport.height || 560;
    const logicalInset = Math.max(46, Math.min(82, Math.round(54 * (560 / Math.max(280, clientH)))));
    engineRef.current?.setHudTopInset(logicalInset);
  }, [isMobileMode, isRotatedLandscape, isFullscreen, hud.phase, viewport.width, viewport.height]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      engineRef.current?.handleResize();
    });
    const timer = window.setTimeout(() => {
      engineRef.current?.handleResize();
    }, 140);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [isMobileMode, isRotatedLandscape, isFullscreen, isImmersive, touchVisible, viewport.width, viewport.height]);

  const dialogueUiLocked = hud.isDialogueUiLocked || hud.dialogueState !== 'IDLE';

  const openModal = useCallback((modal: Exclude<ActiveModal, null>) => {
    if (engineRef.current?.isDialogueUiLocked()) return;
    setActiveModal(modal);
    engineRef.current?.setPaused(true);
  }, []);

  const open3D = useCallback((mode: ShowcaseMode = 'characters') => {
    if (engineRef.current?.isDialogueUiLocked()) return;
    setShowcaseMode(mode);
    setActiveModal('three3d');
    engineRef.current?.setPaused(true);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.getHudSnapshot().pendingStageClear) {
      engine.proceedToNextStage();
    } else {
      engine.setPaused(false);
    }
  }, []);

  const isArenaPostRun = hud.phase === 'over' && hud.gameMode === 'arena';
  const isTimeAttackPostRun = hud.phase === 'win' && hud.gameMode === 'timeattack';

  const triggerAdRestart = useCallback(
    (mode: 'restart' | 'continue') => {
      if (!runtimeConfigRef.current.adsEnabled) {
        setActiveModal(null);
        engineRef.current?.completeAdAction(mode);
        return;
      }
      const adPoolCount = Math.max(1, dynamicAds.length || AD_CREATIVES.length);
      setActiveModal(null);
      engineRef.current?.setPaused(true);
      setAdGate((prev) => ({
        open: true,
        mode,
        spotIndex: (prev.spotIndex + 1) % adPoolCount,
      }));
    },
    [dynamicAds.length]
  );

  const handleCompleteAd = useCallback((chosenMode: 'restart' | 'continue') => {
    setAdGate((prev) => ({ ...prev, open: false }));
    engineRef.current?.completeAdAction(chosenMode);
  }, []);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (activeModal) {
          e.preventDefault();
          e.stopPropagation();
          closeModal();
          return;
        }
        if (dialogueUiLocked || hud.activeDialogue) {
          return;
        }
        if (isStageFullscreen) {
          e.preventDefault();
          e.stopPropagation();
          setIsStageFullscreen(false);
          setFullscreenNotice(null);
          requestAnimationFrame(() => engineRef.current?.handleResize());
          return;
        }
      }
      if (
        dialogueUiLocked ||
        hud.activeDialogue ||
        hud.activeSecretRelic ||
        hud.activeFountainCutscene ||
        adGate.open ||
        activeModal ||
        isArenaPostRun ||
        isTimeAttackPostRun ||
        hud.activePuzzleLevel !== null
      ) {
        return;
      }
      if (e.code === 'KeyB') {
        e.preventDefault();
        openModal('forge');
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        openModal('skills');
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        open3D('characters');
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        openModal('achievements');
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        openModal('stocks');
      } else if (e.code === 'KeyK' && hud.gameMode === 'campaign') {
        e.preventDefault();
        openModal('destiny');
      }
    };
    window.addEventListener('keydown', onShortcut, true);
    return () => window.removeEventListener('keydown', onShortcut, true);
  }, [
    dialogueUiLocked,
    hud.activeDialogue,
    hud.activeSecretRelic,
    hud.activeFountainCutscene,
    hud.activePuzzleLevel,
    hud.gameMode,
    adGate.open,
    activeModal,
    isArenaPostRun,
    isTimeAttackPostRun,
    isStageFullscreen,
    openModal,
    closeModal,
    open3D,
  ]);

  const handleStartArena = useCallback((startBiome: number) => {
    setActiveModal(null);
    setSelectedArenaBiome(startBiome);
    engineRef.current?.startArena(startBiome);
  }, []);

  const handleStartTimeAttack = useCallback((levelIndex: number) => {
    const started = engineRef.current?.startTimeAttack(levelIndex);
    if (started) {
      setActiveModal(null);
      setSelectedTimeAttackLevel(levelIndex);
    }
  }, []);

  const handleReturnToMenu = useCallback(() => {
    setActiveModal(null);
    engineRef.current?.exitToMenu();
  }, []);

  const handlePrimaryAction = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || dialogueUiLocked || engine.isDialogueUiLocked()) return;

    if (hud.phase === 'over' && hud.gameMode === 'arena') {
      setActiveModal(null);
      engine.setPaused(false);
      engine.startArena(selectedArenaBiome);
      return;
    }
    if (hud.phase === 'win' && hud.gameMode === 'timeattack') {
      setActiveModal(null);
      engine.setPaused(false);
      engine.startTimeAttack(hud.timeAttack.levelIndex);
      return;
    }
    if (hud.phase === 'over' || hud.phase === 'win') {
      triggerAdRestart(hud.phase === 'over' && saveSummary.exists ? 'continue' : 'restart');
      return;
    }
    if (hud.phase === 'start') {
      setActiveModal(null);
      engine.setPaused(false);
      engine.begin(false);
      return;
    }
    if (hud.phase === 'intro') {
      setActiveModal(null);
      engine.setPaused(false);
      engine.begin(true);
      return;
    }
    engine.togglePause();
  }, [
    dialogueUiLocked,
    hud.phase,
    hud.gameMode,
    hud.timeAttack.levelIndex,
    selectedArenaBiome,
    saveSummary.exists,
    triggerAdRestart,
  ]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (patch.lang) {
      setLanguage(patch.lang);
    }
    engine.updateSettings(patch);
    setSettings(engine.getSettings());
    setHud(engine.getHudSnapshot());
    setSaveSummary(engine.getSaveSummary());
    if (patch.fps === 0) setFpsText('');
  }, []);

  const handleApplyPreset = useCallback((preset: QualityPresetId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.applyQualityPreset(preset);
    setSettings(engine.getSettings());
  }, []);

  const handleReplayIntro = useCallback(() => {
    setActiveModal(null);
    engineRef.current?.replayIntro();
  }, []);

  const handleSaveGame = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return { ok: false, levelName: '', savedAt: Date.now() };
    const res = engine.saveManualGame();
    setSaveSummary(engine.getSaveSummary());
    return res;
  }, []);

  const handleLoadGame = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return { ok: false, levelName: '' };
    if (hud.phase === 'over' && saveSummary.exists) {
      triggerAdRestart('continue');
      return { ok: true, levelName: saveSummary.levelName };
    }
    const res = engine.loadManualGame();
    setSaveSummary(engine.getSaveSummary());
    if (res.ok) setActiveModal(null);
    return res;
  }, [hud.phase, saveSummary.exists, saveSummary.levelName, triggerAdRestart]);

  const handleResetGame = useCallback(
    (resetSettings: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;
      setActiveModal(null);
      runLevelTransition(() => {
        engine.resetEntireGame({ resetSettings });
        const nextSettings = engine.getSettings();
        if (nextSettings.lang) setLanguage(nextSettings.lang);
        setSettings(nextSettings);
        setMeta(engine.getMeta());
        setHud(engine.getHudSnapshot());
        setSaveSummary(engine.getSaveSummary());
      });
    },
    [runLevelTransition]
  );

  const handleTravel = useCallback((levelIndex: number) => {
    setActiveModal(null);
    engineRef.current?.travelToRegion(levelIndex);
  }, []);

  const handleTouchControl = useCallback((key: string, down: boolean) => {
    engineRef.current?.pressControl(key, down);
  }, []);

  const handleToggleNarr = useCallback(() => {
    const nextVal = settings.narr ? 0 : 1;
    handleUpdateSettings({ narr: nextVal });
    if (!nextVal) {
      soundEngine.resetNarration();
    }
  }, [settings.narr, handleUpdateSettings]);

  const handleSkipNarr = useCallback(() => {
    soundEngine.skipCurrent();
  }, []);

  const handleToggleTouch = useCallback(() => {
    handleUpdateSettings({ touchMode: touchVisible ? 'off' : 'on' });
  }, [touchVisible, handleUpdateSettings]);

  const handleToggleMute = useCallback(() => {
    setMuted(soundEngine.toggleMute());
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (fullscreenBusyRef.current) return;
    fullscreenBusyRef.current = true;

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitFullscreenEnabled?: boolean;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const orientationApi = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void>; unlock?: () => void })
      | undefined;

    const triggerResize = () => {
      requestAnimationFrame(() => engineRef.current?.handleResize());
      window.setTimeout(() => engineRef.current?.handleResize(), 90);
      window.setTimeout(() => engineRef.current?.handleResize(), 280);
    };

    const withTimeout = (maybePromise: Promise<void> | void, ms: number) =>
      Promise.race([
        Promise.resolve(maybePromise).catch(() => undefined),
        new Promise<void>((resolve) => window.setTimeout(resolve, ms)),
      ]);

    const showNotice = (msg: string) => {
      if (fullscreenNoticeTimerRef.current !== null) {
        window.clearTimeout(fullscreenNoticeTimerRef.current);
      }
      setFullscreenNotice(msg);
      fullscreenNoticeTimerRef.current = window.setTimeout(() => {
        setFullscreenNotice(null);
        fullscreenNoticeTimerRef.current = null;
      }, 4800);
    };

    const tryLockLandscape = () => {
      if (hasTouch && orientationApi?.lock) {
        orientationApi.lock('landscape').catch(() => {});
      }
    };

    const tryUnlockOrientation = () => {
      try {
        orientationApi?.unlock?.();
      } catch {
        // Ignore unsupported orientation unlock
      }
    };

    try {
      const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (activeFs || isStageFullscreen || isBrowserFullscreen) {
        setIsStageFullscreen(false);
        setIsBrowserFullscreen(false);
        setFullscreenNotice(null);
        tryUnlockOrientation();
        if (activeFs) {
          try {
            if (doc.exitFullscreen) {
              await withTimeout(doc.exitFullscreen(), 700);
            } else if (doc.webkitExitFullscreen) {
              await withTimeout(doc.webkitExitFullscreen(), 700);
            }
          } catch {
            // Ignore exit errors and rely on stage reset
          }
          await new Promise<void>((resolve) => window.setTimeout(resolve, 40));
        }
        triggerResize();
        return;
      }

      const nativeAllowed =
        typeof doc.fullscreenEnabled === 'boolean'
          ? doc.fullscreenEnabled
          : typeof doc.webkitFullscreenEnabled === 'boolean'
            ? doc.webkitFullscreenEnabled
            : true;

      type FsTarget = HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      const candidates: FsTarget[] = [];
      if (rootRef.current) candidates.push(rootRef.current as FsTarget);
      if (document.documentElement && document.documentElement !== rootRef.current) {
        candidates.push(document.documentElement as FsTarget);
      }

      const tryRequestNative = async (target: FsTarget): Promise<boolean> => {
        try {
          let result: Promise<void> | void;
          if (target.requestFullscreen) {
            try {
              result = target.requestFullscreen({ navigationUI: 'hide' });
            } catch {
              result = target.requestFullscreen();
            }
          } else if (target.webkitRequestFullscreen) {
            result = target.webkitRequestFullscreen();
          } else {
            return false;
          }

          if (result && typeof (result as Promise<void>).then === 'function') {
            await withTimeout(result, 1000);
          } else {
            await new Promise<void>((resolve) => window.setTimeout(resolve, 110));
          }
          return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
        } catch {
          return false;
        }
      };

      let enteredNative = false;
      if (nativeAllowed) {
        for (const target of candidates) {
          if (await tryRequestNative(target)) {
            enteredNative = true;
            break;
          }
        }
      }

      if (!enteredNative) {
        setIsBrowserFullscreen(false);
        setIsStageFullscreen(true);
        let inIframe = false;
        try {
          inIframe = window.self !== window.top;
        } catch {
          inIframe = true;
        }
        if (inIframe) {
          showNotice(
            isEn
              ? 'Stage Fullscreen active. Preview iframe blocks browser fullscreen — use the preview expand button or F11.'
              : 'تمام‌صفحهٔ داخلی فعال شد. در پنجرهٔ پیش‌نمایش برای تمام‌صفحهٔ کامل مانیتور، دکمه بزرگ‌نمایی نوار بالا یا F11 را بزنید.'
          );
        }
      } else {
        setIsStageFullscreen(false);
        setIsBrowserFullscreen(true);
        setFullscreenNotice(null);
      }
      tryLockLandscape();
      triggerResize();
    } finally {
      fullscreenBusyRef.current = false;
    }
  }, [hasTouch, isStageFullscreen, isBrowserFullscreen, isEn]);

  const dismissCurrentToast = useCallback(() => {
    setAchievementQueue((prev) => prev.slice(1));
  }, []);

  const activeWeapon = getEffectiveWeaponConfig(meta.weaponTier, meta.equippedSwordStyle);
  const localizedWeaponVisual = getLocalizedWeaponTier(activeWeapon.visualTier, lang);
  const activeMace = getLocalizedMaceTier(getMaceTierByLevel(meta.maceTier), lang);
  const activeBow = getLocalizedBowTier(getBowTierByLevel(meta.bowTier), lang);
  const unlockedAchCount = ACHIEVEMENTS.filter((a) => meta.achievements.includes(a.id)).length;
  const activeBiomeIndex =
    hud.gameMode === 'arena'
      ? hud.arena.biomeIndex
      : hud.gameMode === 'timeattack'
        ? hud.timeAttack.levelIndex
        : hud.levelIndex;
  const biomeTheme = getBiomeUiTheme(activeBiomeIndex);
  const activeLevelQuests =
    hud.phase === 'play' &&
    hud.gameMode === 'campaign' &&
    hud.activePuzzleLevel === null &&
    !hud.activeFountainCutscene &&
    !hud.activeDialogue &&
    !activeModal
      ? SIDE_QUESTS.filter(
          (q) => q.levelIndex === hud.levelIndex && hud.questStatus[q.id] === 'active'
        ).map((q) => getLocalizedSideQuest(q, lang))
      : [];
  const showDesktopBottomQuest = !touchVisible && !isImmersive && activeLevelQuests.length > 0;
  const showTopRightQuestStack = (touchVisible || isImmersive) && activeLevelQuests.length > 0;
  const showComboHud =
    hud.phase === 'play' &&
    hud.activePuzzleLevel === null &&
    !hud.activeFountainCutscene &&
    !activeModal &&
    hud.comboCount >= 2 &&
    hud.comboTimer > 0;

  const prevComboStageRef = useRef<number>(0);
  const [comboStageShake, setComboStageShake] = useState<'none' | 'high' | 'mega'>('none');

  useEffect(() => {
    const prev = prevComboStageRef.current;
    prevComboStageRef.current = hud.comboCount;
    if (hud.phase !== 'play' || hud.comboCount <= prev || settings.shake <= 0) return;
    const hitMega = (prev < 20 && hud.comboCount >= 20) || (hud.comboCount >= 20 && hud.comboCount % 10 === 0);
    const hitHigh = (prev < 10 && hud.comboCount >= 10) || hud.comboCount === 15;
    if (!hitMega && !hitHigh) return;
    const tier: 'high' | 'mega' = hitMega ? 'mega' : 'high';
    setComboStageShake(tier);
    const timer = window.setTimeout(() => setComboStageShake('none'), tier === 'mega' ? 500 : 380);
    return () => window.clearTimeout(timer);
  }, [hud.comboCount, hud.phase, settings.shake]);

  const biomeCssVars = {
    '--biome-ambient-top': biomeTheme.ambientTop,
    '--biome-ambient-mid': biomeTheme.ambientMid,
    '--biome-ambient-bot': biomeTheme.ambientBottom,
    '--biome-glow': biomeTheme.glowRgba,
    '--biome-border': biomeTheme.borderRgba,
    '--biome-accent': biomeTheme.accentHex,
    '--biome-panel-bg': biomeTheme.panelBg,
    '--biome-btn-bg': biomeTheme.btnBg,
    '--biome-btn-hover': biomeTheme.btnHoverBg,
  } as CSSProperties;

  const rootStyle: CSSProperties = isRotatedLandscape
    ? {
        ...biomeCssVars,
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: `${viewport.height}px`,
        height: `${viewport.width}px`,
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
        overflow: 'hidden',
        zIndex: 40,
      }
    : biomeCssVars;

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      className={
        isRotatedLandscape
          ? 'flex flex-col overflow-hidden bg-[#05030b] text-[#f5e6c4] select-none'
          : isFullscreen || isMobileMode
            ? 'fixed inset-0 z-50 flex h-full w-full flex-col overflow-hidden bg-[#05030b] text-[#f5e6c4] select-none'
            : 'flex h-dvh w-screen flex-col overflow-hidden bg-[#0b0714] text-[#f5e6c4] select-none'
      }
    >
      <AchievementToast
        event={achievementQueue[0] ?? null}
        unlockedCount={unlockedAchCount}
        totalCount={ACHIEVEMENTS.length}
        onDismiss={dismissCurrentToast}
        onOpenAchievements={() => openModal('achievements')}
      />

      {!isMobileMode && !isFullscreen && (
        <TopBar
          phase={hud.phase}
          paused={paused}
          fpsText={fpsText}
          muted={muted}
          compact={isImmersive}
          isMobile={isMobileViewport}
          isFullscreen={isFullscreen}
          touchVisible={touchVisible}
          dialogueLocked={dialogueUiLocked}
          onOpenMenu={() => openModal('stocks')}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleTouch={handleToggleTouch}
          onPrimaryAction={handlePrimaryAction}
        />
      )}

      {isMobileMode &&
        hud.phase !== 'start' &&
        !activeModal &&
        hud.activePuzzleLevel === null &&
        !hud.activeFountainCutscene && (
          <button
            type="button"
            disabled={dialogueUiLocked}
            onClick={() => openModal('stocks')}
            aria-label={isEn ? 'Open game menu' : 'باز کردن منوی بازی'}
            style={{
              left: 'max(0.55rem, env(safe-area-inset-left))',
              top: 'max(0.35rem, env(safe-area-inset-top))',
              textShadow: '0 2px 6px rgba(0,0,0,0.92)',
            }}
            className="fixed z-[60] flex cursor-pointer items-center gap-1.5 border-0 bg-transparent px-1.5 py-1 text-xs font-extrabold text-[#ffe28a] shadow-none transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Menu className="h-5 w-5 shrink-0 drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]" />
            <span>{isEn ? 'Menu' : 'منو'}</span>
          </button>
        )}

      {!isMobileMode &&
        isFullscreen &&
        !activeModal &&
        hud.activePuzzleLevel === null &&
        !hud.activeFountainCutscene && (
          <div className="pointer-events-none fixed inset-x-0 top-[max(0.45rem,env(safe-area-inset-top))] z-[60] flex items-center justify-between gap-2 ps-[max(0.65rem,env(safe-area-inset-left))] pe-[max(0.65rem,env(safe-area-inset-right))]">
            <button
              type="button"
              disabled={dialogueUiLocked}
              onClick={() => openModal('stocks')}
              aria-label={isEn ? 'Open game menu' : 'باز کردن منوی بازی'}
              className="persian-art-btn pointer-events-auto flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-extrabold text-[#ffe28a] shadow-lg backdrop-blur-md disabled:cursor-not-allowed disabled:opacity-40 sm:h-10"
            >
              <Menu className="h-4 w-4 shrink-0 text-[#f6d98a]" />
              <span>{isEn ? 'Menu' : 'منو'}</span>
            </button>

            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleMute}
                title={
                  muted
                    ? isEn
                      ? 'Unmute audio'
                      : 'وصل کردن صدا'
                    : isEn
                      ? 'Mute audio'
                      : 'بی‌صدا کردن بازی'
                }
                aria-label={
                  muted
                    ? isEn
                      ? 'Unmute audio'
                      : 'وصل کردن صدا'
                    : isEn
                      ? 'Mute audio'
                      : 'بی‌صدا کردن بازی'
                }
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border shadow-lg backdrop-blur-md transition-colors sm:h-10 sm:w-10 ${
                  muted
                    ? 'border-[#ff7b89]/55 bg-[#2d1422]/85 text-[#ff9ca8]'
                    : 'persian-art-btn text-[#f6d98a]'
                }`}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                disabled={dialogueUiLocked}
                onClick={handlePrimaryAction}
                title={paused ? (isEn ? 'Resume game' : 'ادامه بازی') : isEn ? 'Pause game' : 'توقف بازی'}
                aria-label={
                  paused ? (isEn ? 'Resume game' : 'ادامه بازی') : isEn ? 'Pause game' : 'توقف بازی'
                }
                className="persian-art-btn flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#f6d98a] shadow-lg backdrop-blur-md disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={isEn ? 'Exit fullscreen' : 'خروج از تمام‌صفحه'}
                aria-label={isEn ? 'Exit fullscreen' : 'خروج از تمام‌صفحه'}
                className="flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#7fe8ff]/65 bg-[#12263f]/92 px-2.5 text-xs font-extrabold text-[#b9f6ff] shadow-lg backdrop-blur-md transition-colors hover:bg-[#1a375c] sm:h-10 sm:px-3"
              >
                <Minimize2 className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">
                  {isEn ? 'Exit Fullscreen' : 'خروج تمام‌صفحه'}
                </span>
                <span className="sm:hidden">{isEn ? 'Exit' : 'خروج'}</span>
              </button>
            </div>
          </div>
        )}

      {isFullscreen && fullscreenNotice && !activeModal && (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="pointer-events-none fixed inset-x-0 bottom-3 z-[60] flex justify-center px-3"
        >
          <div className="pointer-events-auto flex max-w-lg items-center gap-2 rounded-xl border border-[#7fe8ff]/45 bg-[#111e38]/94 px-3 py-1.5 text-[11px] font-medium text-[#d4f4ff] shadow-xl">
            <span>{fullscreenNotice}</span>
            <button
              type="button"
              onClick={() => setFullscreenNotice(null)}
              aria-label={isEn ? 'Dismiss' : 'بستن'}
              className="shrink-0 cursor-pointer rounded p-0.5 text-[#9ceeff] hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main
        className={
          isImmersive
            ? 'relative z-0 flex min-h-0 flex-1 w-full flex-col items-center justify-center overflow-hidden bg-[#05030b]'
            : 'game-viewport-wrapper relative z-0 mx-auto flex min-h-0 w-full flex-1 flex-col items-center justify-center px-1.5 py-1 sm:px-4 sm:py-2'
        }
      >
        <div
          className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden"
          style={isImmersive ? undefined : { containerType: 'size' }}
        >
          <div
            style={
              isImmersive
                ? { width: '100%', height: '100%' }
                : {
                    width: 'min(100cqw, calc(100cqh * 16 / 9))',
                    height: 'min(100cqh, calc(100cqw * 9 / 16))',
                    borderColor: biomeTheme.borderRgba,
                  }
            }
            className={`${
              isImmersive
                ? 'relative overflow-hidden bg-[#0d0818]'
                : 'relative overflow-hidden rounded-xl border bg-[#0d0818] shadow-[0_24px_80px_rgba(0,0,0,0.75)] transition-colors duration-500 sm:rounded-2xl'
            }${
              comboStageShake === 'mega'
                ? ' stage-combo-shake-mega'
                : comboStageShake === 'high'
                  ? ' stage-combo-shake-high'
                  : ''
            }`}
          >
            <canvas
              ref={canvasRef}
              width={1000}
              height={560}
              className="block h-full w-full cursor-pointer touch-none"
            />

            <BiomeWeatherOverlay
              biomeIndex={activeBiomeIndex}
              enabled={settings.weather !== 0 && !isMobileMode}
              paused={paused || Boolean(activeModal)}
            />

            {isImmersive &&
              !activeModal &&
              !isArenaPostRun &&
              !isTimeAttackPostRun &&
              !hud.activeDialogue &&
              !hud.activeFountainCutscene &&
              hud.activePuzzleLevel === null && (
                <div
                  className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-2 ${
                    touchVisible
                      ? isMobileMode
                        ? 'bottom-2.5'
                        : isFullscreen
                          ? 'bottom-[98px]'
                          : 'bottom-[96px]'
                      : isFullscreen
                        ? 'bottom-3'
                        : 'bottom-2.5'
                  }`}
                >
                  <div
                    className={`pointer-events-auto w-full ${
                      isMobileMode && touchVisible
                        ? 'max-w-[min(430px,calc(100%-290px))]'
                        : 'max-w-lg'
                    }`}
                  >
                    <SubtitleBar
                      subtitle={subtitle}
                      narrEnabled={Boolean(settings.narr)}
                      narrMode={settings.narrMode}
                      compact
                      onToggleNarr={handleToggleNarr}
                      onSkip={handleSkipNarr}
                      onSwitchNarrMode={(mode) => handleUpdateSettings({ narr: 1, narrMode: mode })}
                      onRetryAi={() => {
                        soundEngine.retryAiNarration();
                        handleUpdateSettings({ narr: 1, narrMode: 'ai' });
                      }}
                    />
                  </div>
                </div>
              )}

            {(showTopRightQuestStack || showComboHud) && (
              <div
                className={`pointer-events-none absolute end-2.5 z-10 flex flex-col items-end gap-1.5 ${
                  isFullscreen ? 'top-[28.5%]' : 'top-[20%]'
                }`}
              >
                {showTopRightQuestStack &&
                  activeLevelQuests.map((q) => {
                    const prog = Math.min(q.targetCount, hud.questProgress?.[q.id] ?? 0);
                    return (
                      <div
                        key={q.id}
                        style={{
                          borderColor: biomeTheme.borderRgba,
                          backgroundColor: biomeTheme.panelBg,
                        }}
                        className="max-w-[195px] rounded-lg border px-2.5 py-1.5 text-start backdrop-blur-sm"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10.5px] font-extrabold text-[#f6d98a]">
                          <span className="truncate">
                            {isEn ? `Quest: ${q.title}` : `مأموریت: ${q.title}`}
                          </span>
                          {q.targetCount > 1 && (
                            <span className="shrink-0 tabular-nums text-[#7fe8a8]">
                              {formatNumber(prog, lang)}/{formatNumber(q.targetCount, lang)}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[9.5px] text-[#cbb894]">
                          {q.relicTitle}
                        </p>
                      </div>
                    );
                  })}

                {showComboHud && (
                  <ComboHud
                    stacked
                    comboCount={hud.comboCount}
                    comboTimer={hud.comboTimer}
                    shakeEnabled={settings.shake > 0}
                  />
                )}
              </div>
            )}

            {showDesktopBottomQuest && (
              <div className="pointer-events-none absolute end-2.5 bottom-3 z-10 flex max-w-[270px] flex-col gap-1.5">
                {activeLevelQuests.map((q) => {
                  const prog = Math.min(q.targetCount, hud.questProgress?.[q.id] ?? 0);
                  return (
                    <div
                      key={q.id}
                      style={{
                        borderColor: biomeTheme.borderRgba,
                        backgroundColor: biomeTheme.panelBg,
                      }}
                      className="rounded-lg border px-2.5 py-1.5 text-start backdrop-blur-sm"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#f6d98a]">
                        <span className="truncate">
                          {isEn ? `Quest: ${q.title}` : `مأموریت: ${q.title}`}
                        </span>
                        {q.targetCount > 1 && (
                          <span className="shrink-0 tabular-nums text-[#7fe8a8]">
                            {formatNumber(prog, lang)}/{formatNumber(q.targetCount, lang)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-[#cbb894]">
                        {q.relicTitle}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {hud.phase === 'start' && !activeModal && (
              isMobileMode ? (
                <MobileMainMenu
                  heroLevel={meta.heroLevel}
                  shards={meta.shards}
                  skillXp={meta.skillXp}
                  canContinue={hud.canContinue}
                  isFullscreen={isFullscreen}
                  isAdmin={adminAccess.isAdmin}
                  muted={muted}
                  saveSummary={saveSummary}
                  customHero={customHero}
                  runtimeConfig={runtimeConfig}
                  activeAnnouncements={activeAnnouncements}
                  onContinueGame={() => {
                    void handleLoadGame();
                  }}
                  onBeginGame={(skipIntro) => engineRef.current?.begin(skipIntro)}
                  onStartArena={() => handleStartArena(selectedArenaBiome)}
                  onOpenArenaModal={() => openModal('arena')}
                  onOpenTimeAttack={() => openModal('timeattack')}
                  onOpenDestinyScroll={() => openModal('destiny')}
                  onOpenSkills={() => openModal('skills')}
                  onOpenCustomHero={() => openModal('custom-hero')}
                  onOpenAtlas={() => openModal('atlas')}
                  onOpen3D={() => open3D('characters')}
                  onOpenStocks={() => openModal('stocks')}
                  onOpenSettings={() => openModal('settings')}
                  onOpenAdmin={() => openModal('admin')}
                  onToggleMute={handleToggleMute}
                  onToggleFullscreen={() => {
                    void handleToggleFullscreen();
                  }}
                  onToggleLang={() => handleUpdateSettings({ lang: isEn ? 'fa' : 'en' })}
                />
              ) : (
                <MainMenuOverlay
                  heroLevel={meta.heroLevel}
                  shards={meta.shards}
                  skillXp={meta.skillXp}
                  canContinue={hud.canContinue}
                  isFullscreen={isFullscreen}
                  isAdmin={adminAccess.isAdmin}
                  saveSummary={saveSummary}
                  customHero={customHero}
                  runtimeConfig={runtimeConfig}
                  activeAnnouncements={activeAnnouncements}
                  startHeroSettled={startHeroSettled}
                  onStartSettled={handleStartSettled}
                  onContinueGame={() => {
                    void handleLoadGame();
                  }}
                  onBeginGame={(skipIntro) => engineRef.current?.begin(skipIntro)}
                  onStartArena={() => handleStartArena(selectedArenaBiome)}
                  onOpenArenaModal={() => openModal('arena')}
                  onOpenTimeAttack={() => openModal('timeattack')}
                  onOpenDestinyScroll={() => openModal('destiny')}
                  onOpenSkills={() => openModal('skills')}
                  onOpenCustomHero={() => openModal('custom-hero')}
                  onOpenAtlas={() => openModal('atlas')}
                  onOpen3D={() => open3D('characters')}
                  onOpenStocks={() => openModal('stocks')}
                  onOpenAdmin={() => openModal('admin')}
                />
              )
            )}

            {hud.phase === 'intro' && !activeModal && (
              <div className="pointer-events-none absolute bottom-3 start-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.begin(true)}
                  className="persian-art-btn pointer-events-auto whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold text-[#f6d98a] backdrop-blur-sm"
                >
                  {isEn ? 'Skip Intro' : 'رد کردن مقدمه'}
                </button>
              </div>
            )}

            {hud.phase === 'play' &&
              hud.nearbyInteraction &&
              !hud.activeDialogue &&
              !hud.activeFountainCutscene &&
              !activeModal &&
              hud.activePuzzleLevel === null && (
                <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.triggerInteract()}
                    className="persian-art-btn pointer-events-auto whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-bold text-[#f6d98a] shadow-lg backdrop-blur-sm sm:text-sm"
                  >
                    [E] {hud.nearbyInteraction.label}
                  </button>
                </div>
              )}

            {hud.phase === 'play' &&
              hud.secretProximity > 0.16 &&
              hud.secretHintLabel &&
              !hud.activeDialogue &&
              !hud.activeSecretRelic &&
              !hud.activeFountainCutscene &&
              !activeModal &&
              hud.activePuzzleLevel === null && (
                <div
                  className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3 ${
                    isFullscreen ? 'top-[118px]' : 'top-16'
                  }`}
                >
                  <div className="text-fade-step rounded-lg border border-[#ffd966]/45 bg-[#19102c]/85 px-4 py-1.5 text-center text-xs font-bold text-[#ffe89c] shadow-lg backdrop-blur-sm">
                    {hud.secretHintLabel}
                  </div>
                </div>
              )}

            {hud.phase === 'over' && hud.gameMode === 'campaign' && !activeModal && !adGate.open && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex flex-wrap justify-center gap-2.5 px-3">
                {saveSummary.exists && (
                  <button
                    type="button"
                    onClick={() => triggerAdRestart('continue')}
                    className="pointer-events-auto rounded-lg border border-[#7fe8ff]/55 bg-[#152442]/92 px-4 py-2 text-xs font-bold text-[#c7f5ff] shadow-lg backdrop-blur-sm transition-colors hover:bg-[#1e355e] sm:text-sm"
                  >
                    {isEn
                      ? `Watch Ad (${formatNumber(runtimeConfig.defaultAdDurationSec, lang)}s) & Continue (${saveSummary.levelName})`
                      : `مشاهده آگهی (${formatNumber(runtimeConfig.defaultAdDurationSec, lang)}ث) و ادامه از ذخیره (${saveSummary.levelName})`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => triggerAdRestart('restart')}
                  className="pointer-events-auto rounded-lg bg-[#d9a441] px-5 py-2 text-xs font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956] sm:text-sm"
                >
                  {isEn
                    ? `Watch Ad (${formatNumber(runtimeConfig.defaultAdDurationSec, lang)}s) & Restart`
                    : `مشاهده آگهی (${formatNumber(runtimeConfig.defaultAdDurationSec, lang)}ث) و شروع دوباره`}
                </button>
              </div>
            )}

            {hud.phase === 'win' && hud.gameMode !== 'timeattack' && !activeModal && !adGate.open && (
              <EndingCinemaOverlay
                endingId={meta.achievedEnding ?? 'united_dawn'}
                score={hud.score}
                heroLevel={hud.heroLevel}
                shards={meta.shards}
                relicsCount={meta.collectedSecretRelics?.length ?? 0}
                choiceHistory={meta.choiceHistory ?? []}
                weaponTier={meta.weaponTier}
                maceTier={meta.maceTier}
                bowTier={meta.bowTier}
                equippedSwordStyle={meta.equippedSwordStyle}
                isCompact={isMobileViewport}
                subtitle={subtitle}
                onOpenCompanions={() => openModal('companions')}
                onReplayCampaign={() => triggerAdRestart('restart')}
              />
            )}

            <div
              aria-hidden="true"
              className={`absolute inset-0 z-30 flex items-center justify-center bg-black transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${
                levelTransition.phase === 'out'
                  ? 'pointer-events-auto opacity-100'
                  : 'pointer-events-none opacity-0'
              }`}
            >
              {levelTransition.label && (
                <div
                  className={`px-6 text-center transition-all duration-300 ease-out motion-reduce:transition-none ${
                    levelTransition.phase === 'out'
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-1 opacity-0'
                  }`}
                >
                  <div className="persian-hairline-divider mx-auto mb-2.5 w-40" aria-hidden="true" />
                  <p className="font-epic-display epic-gold-relief text-base tracking-wide text-[#f6d98a] sm:text-2xl">
                    {levelTransition.label}
                  </p>
                  <div className="persian-hairline-divider mx-auto mt-2.5 w-40" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
        </div>

        {!isImmersive && (
          <>
            <SubtitleBar
              subtitle={subtitle}
              narrEnabled={Boolean(settings.narr)}
              narrMode={settings.narrMode}
              compact={isMobileViewport}
              onToggleNarr={handleToggleNarr}
              onSkip={handleSkipNarr}
              onSwitchNarrMode={(mode) => handleUpdateSettings({ narr: 1, narrMode: mode })}
              onRetryAi={() => {
                soundEngine.retryAiNarration();
                handleUpdateSettings({ narr: 1, narrMode: 'ai' });
              }}
            />

            {isMobileViewport ? (
              <div className="mt-1 flex w-full shrink-0 items-center justify-between gap-2 px-1.5 text-[11px] text-[#cbb894]">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="whitespace-nowrap">
                    {isEn ? 'Lv.' : 'سطح'}{' '}
                    <strong className="tabular-nums text-[#7fe8a8]">
                      {formatNumber(hud.heroLevel, lang)}
                    </strong>
                  </span>
                  <span>·</span>
                  <span className="whitespace-nowrap">
                    {isEn ? 'Score' : 'امتیاز'}{' '}
                    <strong className="tabular-nums text-[#ffd57e]">
                      {formatNumber(hud.score, lang)}
                    </strong>
                  </span>
                  <span>·</span>
                  <span className="whitespace-nowrap">
                    {isEn ? 'Shards' : 'گوهر'}{' '}
                    <strong className="tabular-nums text-[#7fe8ff]">
                      {formatNumber(meta.shards, lang)}
                    </strong>
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => openModal('stocks')}
                    className="min-h-[34px] cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 font-bold text-[#ffe28a] transition-colors hover:bg-white/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn ? 'Menu' : 'منو'}
                  </button>
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => openModal('inventory')}
                    className="min-h-[34px] cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 font-bold text-[#f6d98a] transition-colors hover:bg-white/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn ? 'Inventory' : 'اینونتوری'}
                  </button>
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => openModal('forge')}
                    className="min-h-[34px] cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 font-bold text-[#ffb968] transition-colors hover:bg-white/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn ? 'Forge' : 'آهنگری'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-1.5 flex w-full max-w-[1200px] shrink-0 flex-wrap items-center justify-between gap-3 px-2 text-xs text-[#cbb894]">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {isEn ? 'Hero Lv.:' : 'سطح رزمنده:'}{' '}
                    <strong className="tabular-nums text-[#7fe8a8]">
                      {formatNumber(hud.heroLevel, lang)}
                    </strong>
                    {hud.xpToNext > 0 && (
                      <span className="ms-1 tabular-nums text-[11px] text-[#9ceeff]/90">
                        ({formatNumber(hud.xp, lang)}/{formatNumber(hud.xpToNext, lang)}{' '}
                        {isEn ? 'XP' : 'تجربه'})
                      </span>
                    )}
                  </span>
                  <span>·</span>
                  <span>
                    {isEn ? 'Score:' : 'امتیاز:'}{' '}
                    <strong className="tabular-nums text-[#ffd57e]">
                      {formatNumber(hud.score, lang)}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    {isEn ? 'Ancient Shards:' : 'قطعات باستانی:'}{' '}
                    <strong className="tabular-nums text-[#7fe8ff]">
                      {formatNumber(meta.shards, lang)}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    {isEn ? 'Weapon:' : 'سلاح فعال:'}{' '}
                    <strong className="text-[#f6d98a]">
                      {hud.weapon === 1 ? activeMace.name : localizedWeaponVisual.name}
                    </strong>
                    {(hud.weapon === 1 ? activeMace.damageBonus : activeWeapon.damageBonus) +
                      hud.heroAttackBonus >
                      0 && (
                      <span className="ms-1.5 tabular-nums text-[#7fe8a8]">
                        (+
                        {formatNumber(
                          (hud.weapon === 1 ? activeMace.damageBonus : activeWeapon.damageBonus) +
                            hud.heroAttackBonus,
                          lang
                        )}{' '}
                        {isEn ? 'DMG' : 'ضربه'})
                      </span>
                    )}
                  </span>
                  {hud.abilities.bow && (
                    <>
                      <span>·</span>
                      <span>
                        {isEn ? 'Bow:' : 'کمان:'}{' '}
                        <strong className="text-[#e7d7b4]">{activeBow.name}</strong>
                      </span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg border border-[#d9a441]/30 bg-[#160f28] px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.zoomOut()}
                      disabled={hud.zoom <= 0.71}
                      title={isEn ? 'Zoom Out [ - ]' : 'کوچک‌نمایی (Zoom Out) [ - ]'}
                      className="cursor-pointer whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-bold text-[#f6d98a] transition-colors hover:bg-[#2a1c4a] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.resetZoom()}
                      title={
                        isEn
                          ? 'Reset zoom to 100% [ 0 ] (or mouse wheel)'
                          : 'بازنشانی بزرگ‌نمایی به ۱۰۰٪ [ 0 ] (یا چرخ ماوس)'
                      }
                      className="min-w-[48px] cursor-pointer whitespace-nowrap rounded px-1.5 py-0.5 text-center text-[11px] font-bold tabular-nums text-[#f5e6c4] transition-colors hover:bg-[#2a1c4a]"
                    >
                      {Math.round(hud.zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.zoomIn()}
                      disabled={hud.zoom >= 1.64}
                      title={isEn ? 'Zoom In [ + ]' : 'بزرگ‌نمایی (Zoom In) [ + ]'}
                      className="cursor-pointer whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-bold text-[#f6d98a] transition-colors hover:bg-[#2a1c4a] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => openModal('stocks')}
                    className="cursor-pointer whitespace-nowrap rounded-md px-1.5 py-1 font-bold text-[#ffe28a] underline-offset-4 transition-colors hover:bg-white/5 hover:underline focus-visible:outline-2 focus-visible:outline-[#ffe28a] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn ? 'Menu [M]' : 'منو [M]'}
                  </button>
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => openModal('inventory')}
                    className="cursor-pointer whitespace-nowrap rounded-md px-1.5 py-1 font-bold text-[#f6d98a] underline-offset-4 transition-colors hover:bg-white/5 hover:underline focus-visible:outline-2 focus-visible:outline-[#f6d98a] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn ? 'Inventory' : 'اینونتوری'}
                  </button>
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => openModal('forge')}
                    className="cursor-pointer whitespace-nowrap rounded-md px-1.5 py-1 font-bold text-[#ffb968] underline-offset-4 transition-colors hover:bg-white/5 hover:underline focus-visible:outline-2 focus-visible:outline-[#ffb968] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn ? 'Forge [B]' : 'آهنگری سلاح [B]'}
                  </button>
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => openModal('skills')}
                    className="cursor-pointer whitespace-nowrap rounded-md px-1.5 py-1 font-bold text-[#7fe8a8] underline-offset-4 transition-colors hover:bg-white/5 hover:underline focus-visible:outline-2 focus-visible:outline-[#7fe8a8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn
                      ? `Skills (${formatNumber(meta.skillXp, lang)}) [T]`
                      : `مهارت‌ها (${formatNumber(meta.skillXp, lang)}) [T]`}
                  </button>
                  <button
                    type="button"
                    disabled={dialogueUiLocked}
                    onClick={() => open3D('characters')}
                    className="cursor-pointer whitespace-nowrap rounded-md px-1.5 py-1 font-bold text-[#9ceeff] underline-offset-4 transition-colors hover:bg-white/5 hover:underline focus-visible:outline-2 focus-visible:outline-[#9ceeff] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isEn ? '3D Gallery [V]' : 'تالار سه‌بعدی [V]'}
                  </button>
                </div>
              </div>
            )}

            {hud.gameMode === 'campaign' && !isMobileMode && (
              <DestinyScrollCompactStrip
                currentLevel={hud.levelIndex}
                progressPct={hud.progressPct}
                phase={hud.phase}
                meta={meta}
                onOpenScroll={() => openModal('destiny')}
              />
            )}

            <TouchControls
              visible={touchVisible && hud.activePuzzleLevel === null && !hud.activeFountainCutscene}
              overlayMode={false}
              isCompact={isMobileViewport}
              isRotatedLandscape={isRotatedLandscape}
              isPlaying={
                hud.phase === 'play' &&
                !paused &&
                !dialogueUiLocked &&
                !hud.activeDialogue &&
                !hud.activeFountainCutscene &&
                !activeModal &&
                hud.activePuzzleLevel === null
              }
              abilities={hud.abilities}
              weapon={hud.weapon}
              arrows={hud.arrows}
              energy={hud.energy}
              nearbyInteraction={hud.nearbyInteraction}
              onControl={handleTouchControl}
              onBowPitch={(offset) => engineRef.current?.setTouchBowPitch(offset)}
            />
          </>
        )}
      </main>

      {isImmersive && (
        <TouchControls
          visible={touchVisible && hud.activePuzzleLevel === null && !hud.activeFountainCutscene}
          overlayMode={true}
          isCompact={isMobileViewport}
          isRotatedLandscape={isRotatedLandscape}
          isPlaying={
            hud.phase === 'play' &&
            !paused &&
            !dialogueUiLocked &&
            !hud.activeDialogue &&
            !hud.activeFountainCutscene &&
            !activeModal &&
            hud.activePuzzleLevel === null
          }
          abilities={hud.abilities}
          weapon={hud.weapon}
          arrows={hud.arrows}
          energy={hud.energy}
          nearbyInteraction={hud.nearbyInteraction}
          onControl={handleTouchControl}
          onBowPitch={(offset) => engineRef.current?.setTouchBowPitch(offset)}
        />
      )}

      <DialogueOverlay
        session={hud.activeDialogue}
        dialogueState={hud.dialogueState}
        trust={hud.trust}
        alignment={hud.alignment}
        storyFlags={hud.storyFlags}
        questStatus={hud.questStatus}
        isSpeaking={subtitle.isSpeaking}
        subtitle={subtitle}
        onChoose={(c) => engineRef.current?.chooseDialogueOption(c)}
        onClose={() => engineRef.current?.closeDialogue()}
        onBeginStepNarration={(seqId) => engineRef.current?.beginDialogueStepNarration(seqId)}
        onStepSettled={(seqId) => engineRef.current?.markDialogueStepSettled(seqId)}
        onCompleteOutcome={(seqId) => engineRef.current?.completeDialogueSequence(seqId)}
      />

      <DestinyScrollModal
        open={activeModal === 'destiny'}
        currentLevel={hud.levelIndex}
        progressPct={hud.progressPct}
        phase={hud.phase}
        meta={meta}
        onTravel={handleTravel}
        onStartTimeAttack={handleStartTimeAttack}
        onClose={closeModal}
      />

      <AtlasModal
        open={activeModal === 'atlas'}
        currentLevel={hud.levelIndex}
        meta={meta}
        onTravel={handleTravel}
        onStartTimeAttack={handleStartTimeAttack}
        onClose={closeModal}
      />

      <CompanionsModal
        open={activeModal === 'companions'}
        meta={meta}
        heroMood={hud.heroMood}
        onClose={closeModal}
      />

      <ForgeModal
        open={activeModal === 'forge'}
        meta={meta}
        onUpgradeWeapon={() => engineRef.current?.upgradeWeapon()}
        onUpgradeMace={() => engineRef.current?.upgradeMace()}
        onUpgradeBow={() => engineRef.current?.upgradeBow()}
        onUpgradeQuiver={() => engineRef.current?.upgradeQuiver()}
        onEquipStyle={(s) => engineRef.current?.equipSwordStyle(s)}
        onOpenWeapons3D={() => open3D('weapons')}
        onClose={closeModal}
      />

      <SkillTreeModal
        open={activeModal === 'skills'}
        meta={meta}
        onUnlockSkill={(id) => engineRef.current?.unlockSkill(id)}
        onResetSkills={() => engineRef.current?.resetSkills()}
        onClose={closeModal}
      />

      <StageUpgradeModal
        isOpen={activeModal === 'stage-upgrade'}
        hud={hud}
        onBuyUpgrade={(key) => Boolean(engineRef.current?.buyStageUpgrade(key))}
        onProceedNextStage={() => {
          setActiveModal(null);
          engineRef.current?.proceedToNextStage();
        }}
        onClose={closeModal}
      />

      <ThreeDShowcaseModal
        open={activeModal === 'three3d'}
        initialMode={showcaseMode}
        currentLevel={hud.levelIndex}
        weaponTier={meta.weaponTier}
        maceTier={meta.maceTier}
        bowTier={meta.bowTier}
        equippedSwordStyle={meta.equippedSwordStyle}
        customHero={customHero}
        onOpenCustomHero={() => openModal('custom-hero')}
        onOpenForge={() => openModal('forge')}
        onClose={closeModal}
      />

      <StocksMenu
        open={activeModal === 'stocks'}
        levelIndex={hud.levelIndex}
        shardsCount={meta.shards}
        skillXp={meta.skillXp}
        lightOrbs={hud.lightOrbs ?? 0}
        quiverTier={meta.quiverTier ?? 0}
        unlockedAchievements={unlockedAchCount}
        totalAchievements={ACHIEVEMENTS.length}
        isFullscreen={isFullscreen}
        isMobileLandscape={isMobileMode}
        muted={muted}
        showReturnToMenu={hud.phase !== 'start'}
        isAdminUser={adminAccess.isAdmin}
        signedInEmail={authUser?.email ?? null}
        onClose={closeModal}
        onOpenSettings={() => openModal('settings')}
        onOpenInventory={() => openModal('inventory')}
        onOpenForge={() => openModal('forge')}
        onOpenCompanions={() => openModal('companions')}
        onOpenArena={() => openModal('arena')}
        onOpenTimeAttack={() => openModal('timeattack')}
        onOpenAtlas={() => openModal('atlas')}
        onOpenDestinyScroll={() => openModal('destiny')}
        onOpen3D={() => open3D('characters')}
        onOpenSkills={() => openModal('skills')}
        onOpenStageUpgrades={() => openModal('stage-upgrade')}
        onOpenAchievements={() => openModal('achievements')}
        onOpenCustomHero={() => openModal('custom-hero')}
        onOpenAdmin={() => openModal('admin')}
        onToggleFullscreen={() => {
          closeModal();
          void handleToggleFullscreen();
        }}
        onToggleMute={handleToggleMute}
        onToggleLang={() => handleUpdateSettings({ lang: isEn ? 'fa' : 'en' })}
        onReturnToMenu={handleReturnToMenu}
      />

      <InventoryModal
        open={activeModal === 'inventory'}
        hud={hud}
        meta={meta}
        onEquipSwordStyle={(s) => engineRef.current?.equipSwordStyle(s)}
        onOpenForge={() => openModal('forge')}
        onOpenSkills={() => openModal('skills')}
        onOpen3D={() => open3D('weapons')}
        onClose={closeModal}
      />

      <AchievementsModal
        open={activeModal === 'achievements'}
        meta={meta}
        onClose={closeModal}
      />

      <SettingsModal
        open={activeModal === 'settings'}
        settings={settings}
        saveSummary={saveSummary}
        canSaveCurrentRun={hud.phase === 'play' && hud.gameMode === 'campaign'}
        isMobileLandscape={isMobileMode}
        onUpdate={handleUpdateSettings}
        onApplyPreset={handleApplyPreset}
        onReplayIntro={handleReplayIntro}
        onSaveGame={handleSaveGame}
        onLoadGame={handleLoadGame}
        onResetGame={handleResetGame}
        onClose={closeModal}
      />

      <ArenaLeaderboardModal
        open={activeModal === 'arena' || (isArenaPostRun && !activeModal)}
        isPostRun={isArenaPostRun && activeModal !== 'arena'}
        arenaState={hud.arena}
        heroLevel={hud.heroLevel}
        selectedStartBiome={selectedArenaBiome}
        onSelectStartBiome={setSelectedArenaBiome}
        onStartArena={handleStartArena}
        onReturnToMenu={handleReturnToMenu}
        onClose={closeModal}
      />

      <TimeAttackModal
        open={activeModal === 'timeattack' || (isTimeAttackPostRun && !activeModal)}
        isPostRun={isTimeAttackPostRun && activeModal !== 'timeattack'}
        timeAttackState={hud.timeAttack}
        meta={meta}
        selectedLevel={selectedTimeAttackLevel}
        onSelectLevel={setSelectedTimeAttackLevel}
        onStartTimeAttack={handleStartTimeAttack}
        onReturnToMenu={handleReturnToMenu}
        onClose={closeModal}
      />

      {hud.phase === 'play' && hud.activePuzzleLevel !== null && !activeModal && (() => {
        const activeLevelIdx = hud.activePuzzleLevel;
        return (
          <ThirdPersonPuzzleView
            levelIndex={activeLevelIdx}
            equippedSwordStyle={meta.equippedSwordStyle}
            customHero={customHero}
            touchVisible={touchVisible}
            onSolved={() => engineRef.current?.completeActivePuzzle(activeLevelIdx)}
            onExit={() => engineRef.current?.exitPuzzleMode()}
          />
        );
      })()}

      <SecretRelicModal
        relic={hud.activeSecretRelic}
        onClaim={() => engineRef.current?.claimSecretRelic()}
      />

      <FountainCutsceneOverlay
        cutscene={hud.activeFountainCutscene}
        levelIndex={hud.levelIndex}
        equippedSwordStyle={meta.equippedSwordStyle}
        weapon={hud.weapon}
        weaponTier={meta.weaponTier}
        maceTier={meta.maceTier}
        bowTier={meta.bowTier}
        hasBow={Boolean(hud.abilities.bow)}
        onComplete={() => engineRef.current?.completeFountainCutscene()}
      />

      <CustomHeroModal
        open={activeModal === 'custom-hero'}
        activeHero={customHero}
        onApplyHero={(profile) => {
          saveCustomHero(profile);
          setCustomHero(profile);
          engineRef.current?.setCustomHero(profile);
        }}
        onClose={closeModal}
      />

      <AdminBackendModal
        open={activeModal === 'admin'}
        user={authUser}
        adminAccess={adminAccess}
        runtimeConfig={runtimeConfig}
        heroProgress={{
          heroLevel: meta.heroLevel,
          maxKhan: meta.maxLV,
          shards: meta.shards,
          totalScore: meta.score ?? 0,
        }}
        onClose={closeModal}
        onRefreshAccess={() => refreshAdminAndProfile(authUserRef.current)}
      />

      <AdInterstitialModal
        open={adGate.open}
        actionMode={adGate.mode}
        canContinueFromSave={saveSummary.exists}
        saveLabel={saveSummary.levelName}
        initialSpotIndex={adGate.spotIndex}
        dynamicAds={dynamicAds}
        defaultDurationSec={runtimeConfig.defaultAdDurationSec}
        onComplete={handleCompleteAd}
      />
    </div>
  );
}
