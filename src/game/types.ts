export type GamePhase = 'start' | 'intro' | 'play' | 'over' | 'win';

export type Language = 'fa' | 'en';
export type QualityPresetId = 'low' | 'med' | 'high' | 'ultra' | 'custom';
export type DifficultyMode = 'beginner' | 'advanced';
export type EnvironmentLightingMode =
  | 'auto_progress'
  | 'real_clock'
  | 'sunrise'
  | 'noon'
  | 'sunset'
  | 'night';
export type LightingPhaseName = 'sunrise' | 'noon' | 'sunset' | 'night';

export interface DynamicLightingState {
  mode: EnvironmentLightingMode;
  phase: LightingPhaseName;
  cycle01: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  horizonGlow: string;
  sunColor: string;
  sunRgb: string;
  sunYNorm: number;
  sunXNorm: number;
  sunAlpha: number;
  moonAlpha: number;
  starAlpha: number;
  ambientColor: string;
  gradeTint: string;
  gradeAlpha: number;
  rimColor: string;
  rimAlpha: number;
  torchBoost: number;
}

export type CustomHeroHeadgear = 'helmet' | 'hood' | 'crown' | 'hair' | 'turban' | 'mask';
export type CustomHeroArmorStyle = 'lamellar' | 'robes' | 'shadow' | 'royal';
export type CustomHeroCapeStyle = 'leopard' | 'royal' | 'tattered' | 'scarf' | 'none';
export type CustomHeroArchetype = 'warrior' | 'assassin' | 'mystic' | 'royal';
export type CustomHeroBeardStyle = 'none' | 'short' | 'royal';

export interface CustomHeroProfile {
  id: string;
  nameFa: string;
  nameEn: string;
  titleFa: string;
  titleEn: string;
  archetype: CustomHeroArchetype;
  armorStyle: CustomHeroArmorStyle;
  headgear: CustomHeroHeadgear;
  capeStyle: CustomHeroCapeStyle;
  beardStyle: CustomHeroBeardStyle;
  hasPlume: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  capeColor: string;
  eyeColor: string;
  auraColor: string;
  bladeColor: string;
  portraitDataUrl?: string;
  summaryFa: string;
  summaryEn: string;
  createdAt: number;
}

export interface RopeDef {
  x: number;
  y: number;
  len: number;
  swingAmp?: number;
  speed?: number;
  phase?: number;
}

export interface RopeRuntimeState extends RopeDef {
  ang: number;
  angVel: number;
  swingPhase: number;
}

export interface PipeDef {
  kind: 'h' | 'v';
  x: number;
  y: number;
  len: number;
}

export interface LadderDef {
  x: number;
  y: number;
  h: number;
  w?: number;
}

export interface QuiverDef {
  id?: string;
  x: number;
  y?: number;
  arrows?: number;
}

export interface QuiverWorldState {
  id: string;
  x: number;
  y: number;
  arrows: number;
  collected: boolean;
}

export interface HangingVineObstacle {
  id: string;
  x: number;
  anchorY: number;
  groundY: number;
  width: number;
  len: number;
  swayPhase: number;
  swayVel: number;
  swayAng: number;
  hp: number;
  maxHp: number;
  severed: boolean;
  regrowTimer: number;
  flash: number;
  seed: number;
}

export type NarrationMode = 'offline' | 'ai' | 'browser' | 'subtitles';
export type SpeakerRole =
  | 'narrator'
  | 'arsham'
  | 'div'
  | 'haman'
  | 'aqrab'
  | 'bahman'
  | 'zahhak'
  | 'sepahbod'
  | 'ahriman'
  | 'simorgh'
  | 'gordafarid'
  | 'mobed'
  | 'mehrnaz'
  | 'qaren';

export type CharacterId =
  | 'arsham'
  | 'gordafarid'
  | 'mobed'
  | 'mehrnaz'
  | 'qaren'
  | 'simorgh'
  | 'div'
  | 'haman'
  | 'aqrab'
  | 'bahman'
  | 'zahhak'
  | 'sepahbod'
  | 'ahriman';

export type FacialMood =
  | 'calm'
  | 'determined'
  | 'joyful'
  | 'worried'
  | 'angry'
  | 'mystic'
  | 'wounded';

export type QuestStatus = 'locked' | 'active' | 'completed';

export type EndingId =
  | 'united_dawn'
  | 'eternal_stars'
  | 'phoenix_rebirth'
  | 'iron_sovereign'
  | 'lone_guardian'
  | 'shadow_crown';

export type ChoiceCategory = 'moral' | 'strategic';

export interface StoryChoiceRecord {
  eventId: string;
  eventTitle: string;
  levelIndex: number;
  choiceId: string;
  choiceLabel: string;
  consequenceSummary: string;
  category: ChoiceCategory;
  resultingEndingId?: EndingId;
  alignmentDelta?: Partial<StoryAlignment>;
  unlockedByFlag?: string;
  timestamp: number;
}

export interface StoryAlignment {
  honor: number;
  wisdom: number;
  fury: number;
}

export interface GameSettings {
  q: QualityPresetId;
  res: string;
  refl: number;
  light: number;
  bloom: number;
  grade: number;
  grain: number;
  vig: number;
  fog: number;
  shake: number;
  parts: string;
  intro: number;
  music: number;
  sfx: number;
  musicVol?: number;
  sfxVol?: number;
  narr: number;
  narrMode: NarrationMode;
  narrSpeed?: number;
  offlineDefaultApplied?: boolean;
  fastNarrDefaultApplied?: boolean;
  mobilePerfApplied?: boolean;
  once: number;
  fps: number;
  touchMode?: 'auto' | 'on' | 'off';
  weather?: number;
  hudHealthOpacity?: number;
  hudHealthPos?: HudCornerPos;
  hudBowOpacity?: number;
  hudBowPos?: HudCornerPos;
  musicSource?: 'auto' | 'synth';
  difficulty?: DifficultyMode;
  lang?: Language;
  lightingMode?: EnvironmentLightingMode;
  postProcess?: number;
  bloomIntensity?: number;
  chromaticIntensity?: number;
  grainIntensity?: number;
}

export type HudCornerPos = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type AbilityKey = 'dash' | 'wj' | 'dj' | 'bow' | 'gz';

export interface RegionInfo {
  id: number;
  icon: string;
  name: string;
  shortDesc: string;
  chronicle: string;
  epicAtmosphere: string;
  atmosphereMood: string;
  biomeLabel: string;
  bossName?: string;
}

export interface SteleEntry {
  id: string;
  levelIndex: number;
  x: number;
  y: number;
  floating?: boolean;
  title: string;
  text: string;
  speaker: SpeakerRole;
  questId?: string;
}

export type StageUpgradeKey = 'health' | 'damage' | 'dash' | 'simurgh';

export type StageUpgrades = Record<StageUpgradeKey, number>;

export interface WorldLightOrbDef {
  id: string;
  levelIndex?: number;
  x: number;
  y: number;
  value?: number;
}

export interface WorldLightOrbState {
  id: string;
  levelIndex?: number;
  x: number;
  y: number;
  amount: number;
  collected: boolean;
  bobOffset: number;
}

export interface SimurghWaveVfx {
  x: number;
  y: number;
  r: number;
  maxR: number;
  l: number;
  maxL: number;
  hitSet: Set<EnemyEntity>;
}

export interface LightningHazard {
  x: number;
  period: number;
  offset: number;
  radius?: number;
  width?: number;
  topY?: number;
  groundY?: number;
  strikeT?: number;
  hitPlayer?: boolean;
}

export interface TorchLightDef {
  x: number;
  y: number;
  radius?: number;
}

export interface PendingStageClear {
  completedLevel: number;
  nextLevel: number;
  orbsEarned: number;
  xpEarned?: number;
  scoreEarned?: number;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  title: string;
  regionLabel: string;
  speaker: SpeakerRole;
  accentColor: string;
  cloakColor: string;
  hairColor: string;
  skinColor: string;
  initialTrust: number;
  backstory: string;
  mainPlotRole: string;
}

export type QuestObjectiveType = 'relic' | 'slay' | 'walls';

export interface SideQuestDef {
  id: string;
  title: string;
  giverKind: 'companion' | 'stele';
  giverId: CharacterId;
  steleId?: string;
  levelIndex: number;
  objectiveType: QuestObjectiveType;
  targetCount: number;
  relicX?: number;
  relicTitle: string;
  relicDesc: string;
  summary: string;
  mainStoryImpact: string;
  rewardText: string;
  rewardShards?: number;
  rewardXp?: number;
  blessingId?: string;
  blessingName?: string;
  blessingDesc?: string;
}

export interface DialogueEffect {
  trustDelta?: Partial<Record<CharacterId, number>>;
  alignmentDelta?: Partial<StoryAlignment>;
  startQuestId?: string;
  completeQuestId?: string;
  setFlag?: string;
  setFlags?: string[];
  clearFlags?: string[];
  grant?: {
    hp?: number;
    arrows?: number;
    farr?: number;
    energy?: number;
    shards?: number;
    lightOrbs?: number;
    bossWeakness?: boolean;
  };
}

export interface DialogueChoice {
  id: string;
  label: string;
  consequenceHint: string;
  outcomeMessage: string;
  category?: ChoiceCategory;
  consequenceSummary?: string;
  requiresFlag?: string;
  requiresAnyFlag?: string[];
  requiresAlignment?: Partial<StoryAlignment>;
  requiresMinTrust?: { characterId: CharacterId; min: number };
  unlockBadgeFa?: string;
  unlockBadgeEn?: string;
  nextNodeId?: string;
  effects: DialogueEffect;
}

export interface DialogueNarrativeStep {
  speaker: SpeakerRole;
  speakerName?: string;
  mood?: FacialMood;
  text: string;
  atmosphereTag?: string;
}

export interface DialogueNode {
  id: string;
  characterId: CharacterId;
  speaker: SpeakerRole;
  mood: FacialMood;
  text: string;
  storySteps?: DialogueNarrativeStep[];
  category?: ChoiceCategory;
  dilemmaTitle?: string;
  contextNote?: string;
  isCrossroad?: boolean;
  choices: DialogueChoice[];
}

export type DialogueState =
  | 'IDLE'
  | 'OPENING'
  | 'NARRATING_STEP'
  | 'AWAITING_INPUT'
  | 'RESOLVING_CHOICE'
  | 'FINISHING_SUBTITLE'
  | 'UNLOCKING';

export interface DialogueSession {
  sequenceId: number;
  encounterId: string;
  node: DialogueNode;
  lastOutcome?: string;
  outcomeOnly?: boolean;
}

export interface EndingInfo {
  id: EndingId;
  title: string;
  subtitle: string;
  narration: string;
  epilogue: string;
  color: string;
}

export interface NpcPlacement {
  id: string;
  characterId: CharacterId;
  levelIndex: number;
  x: number;
  encounterId: string;
  questId?: string;
}

export interface NpcWorldState {
  id: string;
  characterId: CharacterId;
  x: number;
  encounterId: string;
  questId?: string;
  talked: boolean;
  mood: FacialMood;
}

export interface QuestRelicWorldState {
  questId: string;
  title: string;
  x: number;
  completed: boolean;
}

export interface ShockwaveVfx {
  x: number;
  y: number;
  r: number;
  maxR: number;
  col: string;
  l: number;
  m: number;
  lineW: number;
}

export interface StoryBeamVfx {
  x: number;
  col: string;
  l: number;
  m: number;
  w: number;
  label?: string;
}

export type SwordStyleId = 'iron' | 'golden' | 'azargoshnasp' | 'simorgh';

export interface WeaponUpgradeTier {
  level: number;
  styleId: SwordStyleId;
  name: string;
  maceName: string;
  subtitle: string;
  costShards: number;
  costXp: number;
  minHeroLevel?: number;
  damageBonus: number;
  attackSpeedBonus: number;
  reachBonus: number;
  energyBonus: number;
  bladeColor: string;
  edgeColor: string;
  glowColor: string;
  trailColor: string;
  guardColor: string;
  description: string;
}

export interface MaceUpgradeTier {
  level: number;
  name: string;
  subtitle: string;
  costShards: number;
  costXp: number;
  minHeroLevel?: number;
  damageBonus: number;
  attackSpeedBonus: number;
  reachBonus: number;
  energyBonus: number;
  headColor: string;
  trimColor: string;
  glowColor: string;
  description: string;
}

export interface BowUpgradeTier {
  level: number;
  name: string;
  subtitle: string;
  costShards: number;
  costXp: number;
  minHeroLevel?: number;
  damageBonus: number;
  speedBonus: number;
  energyBonus: number;
  woodColor: string;
  trimColor: string;
  arrowColor: string;
  glowColor: string;
  description: string;
}

export interface QuiverUpgradeTier {
  level: number;
  name: string;
  subtitle: string;
  costShards: number;
  costXp: number;
  minHeroLevel?: number;
  maxArrows: number;
  leatherColor: string;
  trimColor: string;
  featherColor: string;
  glowColor: string;
  description: string;
}

export interface AncientShardDef {
  id: string;
  levelIndex: number;
  x: number;
  y: number;
  name: string;
}

export interface AncientShardWorldState extends AncientShardDef {
  collected: boolean;
}

export type BreakableWallType = 'heavy' | 'dash' | 'bow' | 'stone_door';

export interface BreakableWallDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BreakableWallType;
  hp: number;
  opensWayLabel?: string;
}

export interface BreakableWallState extends BreakableWallDef {
  broken: boolean;
  flash: number;
  shake: number;
  stage: 0 | 1 | 2 | 3;
  maxHp: number;
  seed: number;
  collider?: number[];
}

export interface CollapsibleColumnDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fallDir: 1 | -1;
  bridgeLen: number;
  hp: number;
  opensWayLabel?: string;
}

export interface CollapsibleColumnState extends CollapsibleColumnDef {
  collapsed: boolean;
  collapseProgress: number;
  flash: number;
  shake: number;
  maxHp: number;
  bridgeSolid?: number[];
}

export interface PuzzleGateState {
  levelIndex: number;
  x: number;
  title: string;
  difficultyLabel: string;
  solved: boolean;
}

export interface CombatGateDef {
  id: string;
  x: number;
  y?: number;
  h?: number;
  arenaMinX: number;
  arenaMaxX: number;
  title?: string;
}

export interface CombatGateState {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  arenaMinX: number;
  arenaMaxX: number;
  title: string;
  remainingEnemies?: number;
  totalEnemies?: number;
  unlocked: boolean;
  unlockAnim: number;
}

export interface FountainCutsceneState {
  levelIndex: number;
  fountainIdx: number;
  healedHp: number;
  energyGain: number;
  gainedMaxHeart?: boolean;
}

export type ReactivePropKind =
  | 'persepolis_column'
  | 'pasargadae_column'
  | 'ecbatana_column'
  | 'relief_wall'
  | 'royal_arch_banner'
  | 'ice_obelisk'
  | 'frost_column'
  | 'hyrcanian_trunk'
  | 'vine_totem'
  | 'kalut_pillar'
  | 'adobe_wall'
  | 'obsidian_pillar'
  | 'basalt_wall';

export type ReactiveDamageElement = 'stone' | 'fire' | 'frost' | 'void';

export interface ReactivePropState {
  id: string;
  kind: ReactivePropKind;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  stage: 0 | 1 | 2 | 3;
  flash: number;
  shake: number;
  element: ReactiveDamageElement;
  seed: number;
}

export interface WallFlameTrap {
  x: number;
  y: number;
  dir: 1 | -1;
  period: number;
  offset: number;
  range: number;
}

export interface FlameWheelTrap {
  x: number;
  y: number;
  r: number;
  spd: number;
  arms: number;
}

export type PendulumKind = 'mace' | 'log' | 'boulder';

export type PendulumDef = [number, number, number, number, number, PendulumKind?];

export interface GroundBladeTrap {
  x: number;
  y?: number;
  w: number;
  period: number;
  offset: number;
}

export interface CrumblingPlatformDef {
  x: number;
  y: number;
  w: number;
  h?: number;
  delay?: number;
  respawn?: number;
}

export interface CrumblingPlatformState {
  x: number;
  y: number;
  w: number;
  h: number;
  delay: number;
  respawn: number;
  state: 'solid' | 'shaking' | 'fallen';
  timer: number;
}

export interface WallDartLauncher {
  x: number;
  y: number;
  dir: 1 | -1;
  period: number;
  offset: number;
  speed?: number;
}

export interface SubtitleState {
  text: string;
  speaker: SpeakerRole;
  speakerLabel: string;
  isSpeaking: boolean;
  isLoading?: boolean;
  durationMs?: number;
  startedAt?: number;
  audioStartedAt?: number;
  latencyCompensationMs?: number;
  syncToken?: number;
  progress?: number;
  completed?: boolean;
  errorMessage?: string;
  errorCode?: 'quota' | 'auth' | 'config' | 'upstream';
}

export interface NearbyInteraction {
  kind: 'npc' | 'relic' | 'puzzle';
  id: string;
  label: string;
}

export type GameMode = 'campaign' | 'arena' | 'timeattack';

export interface ArenaHudState {
  wave: number;
  score: number;
  kills: number;
  maxCombo: number;
  biomeIndex: number;
  biomeName: string;
  waveState: 'combat' | 'intermission' | 'boss';
  waveCooldownSec: number;
  enemiesRemaining: number;
  elapsedSec: number;
  khansCleared: number;
  weaponName: string;
}

export interface TimeAttackHudState {
  levelIndex: number;
  levelName: string;
  elapsedMs: number;
  deaths: number;
  kills: number;
  finished: boolean;
  bestMs: number | null;
  isNewRecord: boolean;
  weaponName: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  gameMode: GameMode;
  arena: ArenaHudState;
  timeAttack: TimeAttackHudState;
  levelIndex: number;
  levelName: string;
  levelSub: string;
  hp: number;
  maxHp: number;
  farr: number;
  energy: number;
  surgeActive: boolean;
  arrows: number;
  maxArrows: number;
  aliveEnemies: number;
  totalEnemies: number;
  weapon: number;
  comboCount: number;
  comboTimer: number;
  abilities: Partial<Record<AbilityKey, number>>;
  canContinue: boolean;
  progressPct: number;
  heroMood: FacialMood;
  nearbyInteraction: NearbyInteraction | null;
  activeDialogue: DialogueSession | null;
  dialogueState: DialogueState;
  isDialogueUiLocked: boolean;
  activePuzzleLevel: number | null;
  activeFountainCutscene: FountainCutsceneState | null;
  solvedPuzzles: number[];
  trust: Record<CharacterId, number>;
  questStatus: Record<string, QuestStatus>;
  questProgress: Record<string, number>;
  activeBlessings: string[];
  alignment: StoryAlignment;
  achievedEnding: EndingId | null;
  storyFlags: string[];
  choiceHistory: StoryChoiceRecord[];
  shards: number;
  weaponTier: number;
  maceTier: number;
  bowTier: number;
  quiverTier: number;
  equippedSwordStyle: SwordStyleId;
  xp: number;
  xpToNext: number;
  skillXp: number;
  score: number;
  unlockedSkills: string[];
  heroLevel: number;
  heroAttackBonus: number;
  dashCooldownRatio: number;
  airDashReady: boolean;
  zoom: number;
  activeSecretRelic: AncientRelicDef | null;
  secretProximity: number;
  secretHintLabel: string | null;
  collectedSecretRelics: string[];
  lightOrbs: number;
  stageUpgrades: StageUpgrades;
  pendingStageClear: PendingStageClear | null;
  difficulty: DifficultyMode;
  lightingPhase?: LightingPhaseName;
  customHero?: CustomHeroProfile | null;
}

export type AncientRelicKind =
  | 'akinakes'
  | 'simorgh_plaque'
  | 'shahdad_standard'
  | 'kiani_crown'
  | 'damavand_rhyton'
  | 'cyrus_cylinder'
  | 'ecbatana_goblet';

export interface AncientRelicDef {
  id: string;
  levelIndex: number;
  title: string;
  era: string;
  kind: AncientRelicKind;
  lore: string;
  rewardText: string;
  xpReward: number;
  shardReward: number;
  primaryColor: string;
  gemColor: string;
}

export interface SecretZoneDef {
  id: string;
  relicId: string;
  entranceX: number;
  entranceY: number;
  chestX: number;
  chestY: number;
  hintFa: string;
  kind: 'high_vault' | 'sunken_crypt';
}

export interface SecretChestWorldState {
  id: string;
  relicId: string;
  entranceX: number;
  entranceY: number;
  chestX: number;
  chestY: number;
  hintFa: string;
  kind: 'high_vault' | 'sunken_crypt';
  opened: boolean;
  openAnim: number;
  modalTriggered: boolean;
  discoveredTremorPlayed: boolean;
}

export type AchievementCategory = 'combat' | 'exploration' | 'mastery' | 'story';

export type AchievementRarity = 'bronze' | 'silver' | 'gold' | 'mythic';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  target?: number;
}

export interface AchievementUnlockEvent {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  unlockedAt: number;
}

export interface PlayerStats {
  totalKills: number;
  bestNoHitKills: number;
  totalParries: number;
  brokenWalls: number;
  bestCombo: number;
}

export interface MetaProgress {
  maxLV: number;
  abilities: Partial<Record<AbilityKey, number>>;
  discoveredSteles: string[];
  achievements: string[];
  trust: Record<CharacterId, number>;
  questStatus: Record<string, QuestStatus>;
  questProgress: Record<string, number>;
  activeBlessings: string[];
  completedDialogues: string[];
  alignment: StoryAlignment;
  achievedEnding: EndingId | null;
  storyFlags?: string[];
  choiceHistory?: StoryChoiceRecord[];
  shards: number;
  collectedShardIds: string[];
  collectedSecretRelics?: string[];
  weaponTier: number;
  maceTier: number;
  bowTier: number;
  quiverTier?: number;
  equippedSwordStyle: SwordStyleId;
  xp: number;
  skillXp: number;
  score?: number;
  unlockedSkills: string[];
  heroLevel: number;
  solvedPuzzles?: number[];
  completedLevels?: number[];
  timeAttackBestMs?: Record<number, number>;
  stats?: PlayerStats;
  lightOrbs?: number;
  collectedOrbIds?: string[];
  stageUpgrades?: StageUpgrades;
  fountainHpBonus?: number;
  claimedFountains?: string[];
  spokenOnceKeys?: string[];
}

export interface SolidPlatform {
  0: number;
  1: number;
  2: number;
  3: number;
  4?: number;
  5?: number;
  6?: number;
  7?: number;
  8?: number;
  9?: number;
  length: number;
}

export type EnemyType = 's' | 'a' | 'b' | 'w' | 'x' | 'g' | 'c' | 'k' | 'm';

export interface EnemyEntity {
  x: number;
  y: number;
  a: number;
  b: number;
  d: number;
  hp: number;
  mhp?: number;
  hit: number;
  t: number;
  dead: number;
  kb: number;
  st: number;
  fl: number;
  cw: number;
  df?: number;
  ty?: EnemyType;
  tough?: number;
  ar?: number;
  sh?: number;
  must?: number;
  big?: number;
  bt?: number;
  act?: number;
  mv?: number;
  cn?: number;
  fh?: number;
  tx?: number;
  ty2?: number;
  vx2?: number;
  guard?: number;
  phaseSpoken?: number;
  ballX?: number;
  ballY?: number;
  ballAng?: number;
  finalSeal?: number;
  parryGlint?: number;
  critWindow?: number;
  shBypass?: number;
  shieldRaise?: number;
  shieldCd?: number;
  comboReact?: number;
  retreatCd?: number;
  aiRole?: 'vanguard' | 'flanker' | 'skirmisher';
  flankCd?: number;
  comboStep?: number;
  leapY?: number;
  leapStartX?: number;
  leapTargetX?: number;
  leapProg?: number;
  guardianGateId?: string;
  arenaMinX?: number;
  arenaMaxX?: number;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  f: number;
  g: boolean;
  cy: number;
  jb: number;
  dj: number;
  ad: number;
  dash: number;
  dcd: number;
  at: number;
  al: number;
  combo: number;
  chain: number;
  par: number;
  pcd: number;
  wall: number;
  lock: number;
  fl: number;
  fd: number;
  sh: number;
  bcd: number;
  ar: number;
  en: number;
  sg: number;
  ab: Partial<Record<AbilityKey, number>>;
  wp: number;
  heavyCharge?: number;
  heavyStrike?: number;
  clingKind?: 'rope' | 'pipe_h' | 'pipe_v' | 'ladder' | null;
  clingIdx?: number;
  clingT?: number;
  clingAng?: number;
  clingAngVel?: number;
  clingCd?: number;
  wallCoyote?: number;
  lastWall?: number;
  crouch?: boolean;
  crouchT?: number;
}

export interface LevelDef {
  S: number[][];
  sp: number[][];
  cps: number[];
  len: number;
  ex: number;
  ax: number;
  en: Array<[EnemyType, number, number, number, number?, number?]>;
  boss?: [number, number, number, number?];
  pe?: PendulumDef[];
  fj?: number[][];
  fw?: WallFlameTrap[];
  fr?: FlameWheelTrap[];
  gb?: GroundBladeTrap[];
  cr?: CrumblingPlatformDef[];
  wd?: WallDartLauncher[];
  bw?: BreakableWallDef[];
  cc?: CollapsibleColumnDef[];
  ropes?: RopeDef[];
  pipes?: PipeDef[];
  ladders?: LadderDef[];
  quivers?: QuiverDef[];
  puzzleX?: number;
  combatGates?: CombatGateDef[];
  ch?: Array<[number, 'a' | 'b' | 'h', number?]>;
  ab?: Array<[number, number, AbilityKey]>;
  dr?: number[][];
  cp?: number[][];
  secrets?: SecretZoneDef[];
  orbs?: Array<{ id: string; x: number; y: number; value?: number }>;
  torches?: TorchLightDef[];
  lightning?: LightningHazard[];
  th: number;
  name: string;
  sub: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  l: number;
  m: number;
  c: string;
  g: number;
  a?: number;
  sz?: number;
}

export type DebrisMaterial =
  | 'persepolis_stone'
  | 'alborz_ice'
  | 'hyrcanian_wood'
  | 'lut_sandstone'
  | 'damavand_basalt'
  | 'pasargadae_marble'
  | 'ecbatana_glazed'
  | 'crystal';

export interface DebrisChunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  w: number;
  h: number;
  shape: 'slab' | 'shard' | 'splinter' | 'block';
  color: string;
  shadeColor: string;
  edgeColor: string;
  glowColor?: string;
  material: DebrisMaterial;
  life: number;
  maxLife: number;
  bounces: number;
  settled: boolean;
  seed: number;
}

export type WeatherBiome =
  | 'persepolis_dust'
  | 'mountain_snow'
  | 'hyrcanian_forest'
  | 'desert_sand'
  | 'volcanic_ash'
  | 'pasargadae_mist'
  | 'eclipse_spores';

export type WeatherCyclePhase = 'calm' | 'gathering' | 'storm' | 'clearing';

export type WeatherParticleKind =
  | 'mote'
  | 'snow'
  | 'crystal'
  | 'rain'
  | 'leaf'
  | 'pollen'
  | 'sand'
  | 'streak'
  | 'ember'
  | 'ash'
  | 'spore'
  | 'feather';

export interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseVx: number;
  baseVy: number;
  size: number;
  alpha: number;
  depth: number;
  phase: number;
  spin: number;
  angle: number;
  kind: WeatherParticleKind;
  color: string;
  layer: 'bg' | 'mid' | 'fg';
  additive?: boolean;
}

export type TrialEventKind =
  | 'persepolis_collapse'
  | 'hyrcanian_mist_vines'
  | 'lut_sandstorm'
  | 'alborz_blizzard'
  | 'damavand_eruption'
  | 'pasargadae_farr'
  | 'ecbatana_eclipse';

export type TrialZoneKind =
  | 'rubble'
  | 'vine'
  | 'icicle'
  | 'magma'
  | 'farr_beam'
  | 'void_burst';

export interface TrialZone {
  x: number;
  y: number;
  r: number;
  kind: TrialZoneKind;
  t: number;
  warn: number;
  dur: number;
  vy?: number;
  curY?: number;
  hitPlayer?: boolean;
  hitEnemies?: Set<EnemyEntity>;
  lastEnemyPulse?: number;
}

export interface TrialEventState {
  kind: TrialEventKind;
  phase: 'idle' | 'warn' | 'active';
  timer: number;
  duration: number;
  windDir: 1 | -1;
  title: string;
  hint: string;
  zones: TrialZone[];
}

export interface BossVictoryCinematic {
  active: boolean;
  bossType: number;
  bossName: string;
  x: number;
  y: number;
  elapsed: number;
  duration: number;
}

export interface ParallaxSceneState {
  levelIndex: number;
  levelLength: number;
  maxCamX: number;
  camX: number;
  camY: number;
  camRatio: number;
  camVelX: number;
  playerVelX?: number;
  renderAlpha?: number;
  horizonRatio: number;
  tileLoopFactor: number;
  isArena?: boolean;
}

export interface SaveGameSummary {
  exists: boolean;
  levelIndex: number;
  levelName: string;
  progressPct: number;
  savedAt: number | null;
  shards: number;
  weaponTier: number;
  heroLevel?: number;
}

