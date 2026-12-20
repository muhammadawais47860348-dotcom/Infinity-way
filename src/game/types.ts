export type GameMode = 'tutorial' | 'infinity';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type RunOutcome = 'none' | 'tutorial_complete' | 'crash';

export type CityTheme = 'modern' | 'future';

export type ControlMode = 'computer' | 'mobile';

export type CharacterId = 'alex' | 'victor' | 'enea' | 'vengil';

export type ChestCategory = 'wooden' | 'bronze' | 'emerald';

export type ObstacleKind =
  | 'low_barrier'
  | 'overhead_sign'
  | 'double_barrier'
  | 'train_static'
  | 'train_incoming';

export type PickupKind = 'coin' | 'magnet' | 'board_charge';

export type TutorialStepId =
  | 'lane_switch'
  | 'jump'
  | 'slide'
  | 'collect_coins'
  | 'skateboard'
  | 'dodge_train'
  | 'done';

export interface CharacterPalette {
  skin: string;
  hair: string;
  jacket: string;
  shirt: string;
  pants: string;
  accent: string;
  cap?: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  role: string;
  unlockCost: number;
  baseUpgradeCost: number;
  maxLevel: number;
  palette: CharacterPalette;
  baseStats: {
    coinBonusPct: number;
    magnetBonusM: number;
    boardBonusSec: number;
  };
}

export interface SkateboardDef {
  id: string;
  name: string;
  description: string;
  price: number;
  durationSec: number;
  speedBonusPct: number;
  deckColor: string;
  trimColor: string;
  wheelColor: string;
}

export interface ShoesDef {
  id: string;
  name: string;
  description: string;
  price: number;
  jumpBonusPct: number;
  coinMultiplierPct: number;
  upperColor: string;
  soleColor: string;
  stripeColor: string;
}

export interface ChestRewardOdds {
  label: string;
  type: 'coins_small' | 'coins_large' | 'upgrade_token' | 'board_charge' | 'gear_unlock';
  weight: number;
  minAmount: number;
  maxAmount: number;
}

export interface ChestDef {
  id: ChestCategory;
  name: string;
  subtitle: string;
  price: number;
  accentColor: string;
  boxColor: string;
  trimColor: string;
  odds: ChestRewardOdds[];
}

export interface RunRecord {
  id: string;
  mode: GameMode;
  distance: number;
  coins: number;
  characterId: CharacterId;
  cityReached: CityTheme;
  outcome: RunOutcome;
  dateIso: string;
}

export interface GameSettings {
  muted: boolean;
  sfxVolume: number;
  graphicsQuality: 'auto' | 'crisp' | 'balanced';
  cameraShake: boolean;
  laneGuides: boolean;
  controlMode: ControlMode;
}

export interface PlayerSave {
  coins: number;
  highDistance: number;
  totalRuns: number;
  totalDistance: number;
  chestsOpened: number;
  tutorialCompleted: boolean;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  characterLevels: Record<CharacterId, number>;
  characterTokens: Record<CharacterId, number>;
  ownedBoards: string[];
  equippedBoard: string;
  ownedShoes: string[];
  equippedShoes: string;
  boardCharges: number;
  discountSeed: number;
  runHistory: RunRecord[];
  settings: GameSettings;
}

export interface DiscountOffer {
  targetType: 'chest' | 'board' | 'shoes' | 'character';
  targetId: string;
  percentOff: number;
  label: string;
}

export interface ChestOpenResult {
  chestId: ChestCategory;
  rewardLabel: string;
  rewardType: ChestRewardOdds['type'];
  coinsAwarded: number;
  boardChargesAwarded: number;
  tokenCharacterId?: CharacterId;
  tokensAwarded?: number;
  unlockedGearName?: string;
}

export interface ObstacleEntity {
  id: number;
  kind: ObstacleKind;
  lane: number; // -1, 0, 1
  z: number; // distance ahead of player origin (negative = ahead)
  length: number;
  speed: number; // positive moves toward player (+Z)
  height: number;
  bottomY: number;
  hit: boolean;
  cleared: boolean;
  cityTheme: CityTheme;
  colorVariant: number;
}

export interface PickupEntity {
  id: number;
  kind: PickupKind;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  phase: number;
}

export interface RunnerState {
  lane: number;
  targetLane: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  sliding: boolean;
  slideTimer: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  slideBufferTimer: number;
  baseHearts: number;
  maxBaseHearts: number;
  skateboardActive: boolean;
  skateboardTimer: number;
  skateboardMaxDuration: number;
  invulnTimer: number;
  magnetTimer: number;
  magnetMaxDuration: number;
  distance: number;
  coinsRun: number;
  comboCount: number;
  comboTimer: number;
  speed: number;
  hitstopTimer: number;
  cityTheme: CityTheme;
  cityBlend: number; // 0 = modern, 1 = future
  runTime: number;
  tutorialStep: TutorialStepId;
  tutorialProgress: number;
  lastLaneChangeAt: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  outcome: RunOutcome;
  distance: number;
  bestDistance: number;
  isNewBest: boolean;
  coinsRun: number;
  totalCoins: number;
  baseHearts: number;
  maxBaseHearts: number;
  skateboardActive: boolean;
  skateboardRatio: number;
  skateboardSec: number;
  boardCharges: number;
  magnetActive: boolean;
  magnetRatio: number;
  cityTheme: CityTheme;
  speedKmh: number;
  comboCount: number;
  tutorialStep: TutorialStepId;
  tutorialProgress: number;
  muted: boolean;
  selectedCharacter: CharacterId;
  damageBanner: string;
}

export const NATURAL_PALETTE = {
  skyTop: 0x4b9fd4,
  skyHorizon: 0xdff1f9,
  skyFutureTop: 0x5eaed6,
  skyFutureHorizon: 0xe6f4f2,
  sunLight: 0xfff1cf,
  hemiSky: 0x99d0f2,
  hemiGround: 0xa48c6f,
  gravel: 0xb2a592,
  sleeper: 0x6c5540,
  railSteel: 0x76838a,
  concreteLight: 0xdcd5c9,
  concreteMid: 0xbdb4a4,
  platformEdge: 0xd9a734,
  earth: 0xa88f70,
  grass: 0x5f9c54,
  grassWarm: 0x77ab5b,
  treeTrunk: 0x6f5138,
  treeLeafDark: 0x3b6e3f,
  treeLeafMid: 0x528f4e,
  treeLeafLight: 0x74b362,
  brickWarm: 0xc27153,
  sandstone: 0xd9c7aa,
  limestone: 0xebe6db,
  cedar: 0x9a6d48,
  harborBlue: 0x367291,
  ecoTeal: 0x3b968e,
  coinGold: 0xe8b42c,
  coinRim: 0xb88116,
  terracotta: 0xc85a3f,
  espresso: 0x3d352d,
} as const;

export const LANE_WIDTH = 2.65;
export const RUNNER_HALF_WIDTH = 0.42;
export const RUNNER_STAND_HEIGHT = 1.68;
export const RUNNER_SLIDE_HEIGHT = 0.72;
export const GRAVITY = 38;
export const BASE_JUMP_VELOCITY = 14.4;
export const FAST_FALL_VELOCITY = -24;
export const BASE_RUN_SPEED = 18.5;
export const MAX_RUN_SPEED = 36;
export const TUTORIAL_TARGET_DISTANCE = 260;
export const CITY_CYCLE_METERS = 380;
