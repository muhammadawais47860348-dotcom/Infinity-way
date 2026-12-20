import {
  BASE_JUMP_VELOCITY,
  BASE_RUN_SPEED,
  CITY_CYCLE_METERS,
  CityTheme,
  FAST_FALL_VELOCITY,
  GRAVITY,
  LANE_WIDTH,
  MAX_RUN_SPEED,
  ObstacleEntity,
  ObstacleKind,
  PickupEntity,
  RUNNER_HALF_WIDTH,
  RUNNER_SLIDE_HEIGHT,
  RUNNER_STAND_HEIGHT,
  RunnerState,
  TUTORIAL_TARGET_DISTANCE,
  TutorialStepId,
} from './types';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function laneToWorldX(lane: number): number {
  return lane * LANE_WIDTH;
}

export function computeCityPhase(distanceMeters: number): {
  cityTheme: CityTheme;
  cityBlend: number;
} {
  const cyclePos = ((distanceMeters % (CITY_CYCLE_METERS * 2)) + CITY_CYCLE_METERS * 2) % (CITY_CYCLE_METERS * 2);
  const transitionWidth = 65;

  if (cyclePos < CITY_CYCLE_METERS - transitionWidth) {
    return { cityTheme: 'modern', cityBlend: 0 };
  }
  if (cyclePos < CITY_CYCLE_METERS) {
    const t = (cyclePos - (CITY_CYCLE_METERS - transitionWidth)) / transitionWidth;
    return { cityTheme: t >= 0.5 ? 'future' : 'modern', cityBlend: t * t * (3 - 2 * t) };
  }
  if (cyclePos < CITY_CYCLE_METERS * 2 - transitionWidth) {
    return { cityTheme: 'future', cityBlend: 1 };
  }
  const t = (cyclePos - (CITY_CYCLE_METERS * 2 - transitionWidth)) / transitionWidth;
  return { cityTheme: t >= 0.5 ? 'modern' : 'future', cityBlend: 1 - t * t * (3 - 2 * t) };
}

export function computeRunSpeed(distanceMeters: number, skateboardActive: boolean, boardSpeedPct = 0): number {
  const ramp = Math.min(1, distanceMeters / 1600);
  const base = BASE_RUN_SPEED + (MAX_RUN_SPEED - BASE_RUN_SPEED) * ramp;
  const boost = skateboardActive ? 1 + boardSpeedPct / 100 : 1;
  return Math.min(MAX_RUN_SPEED * 1.15, base * boost);
}

export function getRunnerHeight(runner: Pick<RunnerState, 'sliding'>): number {
  return runner.sliding ? RUNNER_SLIDE_HEIGHT : RUNNER_STAND_HEIGHT;
}

export function stepRunnerPhysics(
  runner: RunnerState,
  dt: number,
  jumpMultiplier = 1,
): { jumped: boolean; landed: boolean; slid: boolean } {
  const clampedDt = clamp(dt, 0, 0.05);
  let jumped = false;
  let landed = false;
  let slid = false;

  // Coyote & input buffers
  if (runner.grounded) {
    runner.coyoteTimer = 0.1;
  } else {
    runner.coyoteTimer = Math.max(0, runner.coyoteTimer - clampedDt);
  }

  runner.jumpBufferTimer = Math.max(0, runner.jumpBufferTimer - clampedDt);
  runner.slideBufferTimer = Math.max(0, runner.slideBufferTimer - clampedDt);

  if (runner.jumpBufferTimer > 0 && runner.coyoteTimer > 0) {
    runner.vy = BASE_JUMP_VELOCITY * jumpMultiplier;
    runner.grounded = false;
    runner.coyoteTimer = 0;
    runner.jumpBufferTimer = 0;
    runner.sliding = false;
    runner.slideTimer = 0;
    jumped = true;
  }

  if (runner.slideBufferTimer > 0) {
    if (runner.grounded) {
      runner.sliding = true;
      runner.slideTimer = 0.62;
      runner.slideBufferTimer = 0;
      slid = true;
    } else if (runner.vy > FAST_FALL_VELOCITY * 0.5) {
      runner.vy = FAST_FALL_VELOCITY;
      runner.slideBufferTimer = 0;
      runner.sliding = true;
      runner.slideTimer = 0.5;
      slid = true;
    }
  }

  // Horizontal smooth lane damping
  const targetX = laneToWorldX(runner.targetLane);
  const alphaX = 1 - Math.exp(-15 * clampedDt);
  runner.x += (targetX - runner.x) * alphaX;
  if (Math.abs(targetX - runner.x) < 0.015) {
    runner.x = targetX;
    runner.lane = runner.targetLane;
  }

  // Vertical motion
  if (!runner.grounded || runner.vy > 0) {
    runner.vy -= GRAVITY * clampedDt;
    runner.y += runner.vy * clampedDt;
    if (runner.y <= 0) {
      runner.y = 0;
      if (runner.vy < -2) {
        landed = true;
      }
      runner.vy = 0;
      runner.grounded = true;
    }
  }

  // Slide duration
  if (runner.sliding) {
    runner.slideTimer -= clampedDt;
    if (runner.slideTimer <= 0) {
      runner.sliding = false;
      runner.slideTimer = 0;
    }
  }

  // Timers
  if (runner.invulnTimer > 0) {
    runner.invulnTimer = Math.max(0, runner.invulnTimer - clampedDt);
  }
  if (runner.comboTimer > 0) {
    runner.comboTimer = Math.max(0, runner.comboTimer - clampedDt);
    if (runner.comboTimer <= 0) {
      runner.comboCount = 0;
    }
  }
  if (runner.magnetTimer > 0) {
    runner.magnetTimer = Math.max(0, runner.magnetTimer - clampedDt);
  }
  if (runner.skateboardActive) {
    runner.skateboardTimer = Math.max(0, runner.skateboardTimer - clampedDt);
    if (runner.skateboardTimer <= 0) {
      runner.skateboardActive = false;
      runner.skateboardTimer = 0;
    }
  }

  return { jumped, landed, slid };
}

export function activateSkateboard(
  runner: RunnerState,
  durationSec: number,
  availableCharges: number,
): { activated: boolean; consumedCharge: boolean } {
  if (runner.skateboardActive) {
    return { activated: false, consumedCharge: false };
  }
  if (availableCharges <= 0) {
    return { activated: false, consumedCharge: false };
  }
  runner.skateboardActive = true;
  runner.skateboardTimer = durationSec;
  runner.skateboardMaxDuration = durationSec;
  return { activated: true, consumedCharge: true };
}

export function checkObstacleCollision(
  runner: RunnerState,
  obs: ObstacleEntity,
): boolean {
  if (obs.hit) return false;

  const obsX = laneToWorldX(obs.lane);
  const obsHalfW = obs.kind === 'train_static' || obs.kind === 'train_incoming' ? 1.04 : 0.92;
  const xOverlap = Math.abs(runner.x - obsX) < RUNNER_HALF_WIDTH + obsHalfW - 0.14;
  if (!xOverlap) return false;

  // Player sits at z = 0; forgiving Z bounds
  const zMin = obs.z - obs.length * 0.48;
  const zMax = obs.z + obs.length * 0.48;
  const zOverlap = zMax > -0.35 && zMin < 0.35;
  if (!zOverlap) return false;

  const runnerBottom = runner.y;
  const runnerTop = runner.y + getRunnerHeight(runner);
  const obsBottom = obs.bottomY;
  const obsTop = obs.bottomY + obs.height;

  // Allow slight graze forgiveness on top of low barriers
  const verticalOverlap = runnerTop > obsBottom + 0.12 && runnerBottom < obsTop - 0.18;
  return verticalOverlap;
}

export type CollisionResolution = 'ignored_invuln' | 'shield_absorbed' | 'heart_lost' | 'fatal_crash';

export function resolveCollision(
  runner: RunnerState,
  obs: ObstacleEntity,
): CollisionResolution {
  obs.hit = true;
  if (runner.invulnTimer > 0) {
    return 'ignored_invuln';
  }
  if (runner.skateboardActive) {
    // Skateboard grants a temporary extra Heart that absorbs this hit and ends the skateboard
    runner.skateboardActive = false;
    runner.skateboardTimer = 0;
    runner.invulnTimer = 1.4;
    runner.hitstopTimer = 0.065;
    return 'shield_absorbed';
  }
  runner.baseHearts = Math.max(0, runner.baseHearts - 1);
  runner.invulnTimer = 1.3;
  runner.hitstopTimer = 0.065;
  return runner.baseHearts <= 0 ? 'fatal_crash' : 'heart_lost';
}

export function stepPickupMagnet(
  runner: RunnerState,
  pickup: PickupEntity,
  dt: number,
  magnetRadius: number,
): boolean {
  if (pickup.collected) return false;
  const dx = runner.x - pickup.x;
  const dy = runner.y + 0.9 - pickup.y;
  const dz = 0 - pickup.z;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (pickup.kind === 'coin' && runner.magnetTimer > 0 && distSq < magnetRadius * magnetRadius) {
    const dist = Math.sqrt(Math.max(0.01, distSq));
    const pull = 28 * dt;
    pickup.x += (dx / dist) * Math.min(dist, pull);
    pickup.y += (dy / dist) * Math.min(dist, pull);
    pickup.z += (dz / dist) * Math.min(dist, pull);
  }

  const collectRadius = pickup.kind === 'coin' ? 1.15 : 1.25;
  if (distSq <= collectRadius * collectRadius) {
    pickup.collected = true;
    return true;
  }
  return false;
}

export interface TrackSectionPlan {
  type: 'coin_meadow' | 'barrier_weave' | 'incoming_trains' | 'mixed_express' | 'magnet_bonus';
  cityTheme: CityTheme;
  length: number;
  obstacles: Array<{ kind: ObstacleKind; lane: number; zOffset: number; speed: number }>;
  pickups: Array<{ kind: 'coin' | 'magnet' | 'board_charge'; lane: number; y: number; zOffset: number }>;
}

/**
 * Deterministic seeded helper (Mulberry32 step) so track sections remain fair and testable.
 */
export function nextSeededRand(state: { seed: number }): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(state.seed ^ (state.seed >>> 15), 1 | state.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * Plans the next Infinity Way section.
 * Intentionally alternates between incoming-train action sections and open coin-trail sections
 * (with NO incoming trains) per user requirements.
 */
export function planInfinitySection(
  sectionIndex: number,
  distanceMeters: number,
  rngState: { seed: number },
): TrackSectionPlan {
  const { cityTheme } = computeCityPhase(distanceMeters);
  const obstacles: TrackSectionPlan['obstacles'] = [];
  const pickups: TrackSectionPlan['pickups'] = [];

  // Opening section is always safe and welcoming with coins so players survive first few seconds
  if (sectionIndex === 0) {
    for (let i = 0; i < 6; i++) {
      pickups.push({ kind: 'coin', lane: 0, y: 0.9, zOffset: 10 + i * 3.8 });
    }
    return {
      type: 'coin_meadow',
      cityTheme,
      length: 44,
      obstacles,
      pickups,
    };
  }

  // Every 3rd section after index 0 is a pure coin-trail stretch with zero incoming trains
  const r = nextSeededRand(rngState);
  let type: TrackSectionPlan['type'];
  if (sectionIndex % 3 === 1) {
    type = 'coin_meadow';
  } else if (sectionIndex === 2) {
    type = 'barrier_weave';
  } else if (r < 0.28) {
    type = 'coin_meadow';
  } else if (r < 0.48) {
    type = 'barrier_weave';
  } else if (r < 0.72) {
    type = 'incoming_trains';
  } else if (r < 0.9) {
    type = 'mixed_express';
  } else {
    type = 'magnet_bonus';
  }

  const length = type === 'coin_meadow' ? 52 : 58;

  if (type === 'coin_meadow') {
    // Pure scenic coin trails across lanes with NO incoming trains
    const startLane = Math.floor(nextSeededRand(rngState) * 3) - 1;
    const altLane = startLane === 1 ? 0 : startLane + 1;
    for (let i = 0; i < 10; i++) {
      const lane = i < 5 ? startLane : altLane;
      const arcY = i === 2 || i === 7 ? 2.1 : i === 3 || i === 6 ? 1.65 : 0.9;
      pickups.push({ kind: 'coin', lane, y: arcY, zOffset: 6 + i * 4.2 });
    }
    if (nextSeededRand(rngState) < 0.45) {
      pickups.push({ kind: 'board_charge', lane: -altLane || 0, y: 1.0, zOffset: 26 });
    }
  } else if (type === 'barrier_weave') {
    const lowLane = Math.floor(nextSeededRand(rngState) * 3) - 1;
    const highLane = lowLane === 0 ? 1 : -lowLane;
    obstacles.push({ kind: 'low_barrier', lane: lowLane, zOffset: 16, speed: 0 });
    for (let i = 0; i < 5; i++) {
      const z = 10 + i * 3.0;
      const y = i === 2 ? 2.55 : i === 1 || i === 3 ? 1.9 : 0.95;
      pickups.push({ kind: 'coin', lane: lowLane, y, zOffset: z });
    }
    obstacles.push({ kind: 'overhead_sign', lane: highLane, zOffset: 34, speed: 0 });
    pickups.push({ kind: 'coin', lane: highLane, y: 0.65, zOffset: 34 });
    obstacles.push({ kind: 'low_barrier', lane: 0, zOffset: 48, speed: 0 });
  } else if (type === 'incoming_trains') {
    // Always keep at least 1 lane completely open and navigable!
    const trainLaneA = Math.floor(nextSeededRand(rngState) * 3) - 1;
    const openLane = trainLaneA === 0 ? 1 : 0;
    const trainLaneB = [-1, 0, 1].find((l) => l !== trainLaneA && l !== openLane) ?? -1;

    const trainSpeed = 10 + Math.min(10, distanceMeters / 250);
    obstacles.push({ kind: 'train_incoming', lane: trainLaneA, zOffset: 28, speed: trainSpeed });
    if (distanceMeters > 120 && nextSeededRand(rngState) < 0.65) {
      obstacles.push({ kind: 'train_static', lane: trainLaneB, zOffset: 44, speed: 0 });
    }
    // Safe lane coin guide
    for (let i = 0; i < 7; i++) {
      pickups.push({ kind: 'coin', lane: openLane, y: 0.9, zOffset: 10 + i * 5.2 });
    }
  } else if (type === 'mixed_express') {
    const trainLane = Math.floor(nextSeededRand(rngState) * 3) - 1;
    const safeA = trainLane === -1 ? 0 : -1;
    const safeB = trainLane === 1 ? 0 : 1;
    obstacles.push({ kind: 'train_incoming', lane: trainLane, zOffset: 32, speed: 12 });
    obstacles.push({ kind: 'low_barrier', lane: safeA, zOffset: 20, speed: 0 });
    obstacles.push({ kind: 'overhead_sign', lane: safeB, zOffset: 42, speed: 0 });
    for (let i = 0; i < 5; i++) {
      pickups.push({ kind: 'coin', lane: safeB, y: 0.72, zOffset: 18 + i * 4.5 });
    }
  } else {
    // Magnet bonus stretch with wide tri-lane coin carpet
    pickups.push({ kind: 'magnet', lane: 0, y: 1.15, zOffset: 8 });
    for (let i = 0; i < 7; i++) {
      const z = 14 + i * 4.4;
      for (const lane of [-1, 0, 1]) {
        pickups.push({ kind: 'coin', lane, y: 0.9, zOffset: z });
      }
    }
  }

  return { type, cityTheme, length, obstacles, pickups };
}

export function getTutorialInstruction(
  step: TutorialStepId,
  controlMode: 'computer' | 'mobile' = 'computer',
): {
  title: string;
  hint: string;
} {
  const isMobile = controlMode === 'mobile';
  switch (step) {
    case 'lane_switch':
      return {
        title: 'Switch Lanes',
        hint: isMobile
          ? 'Swipe left or right (or tap the Left / Right buttons) to change tracks.'
          : 'Press A / D or Arrow Left / Right to glide between tracks.',
      };
    case 'jump':
      return {
        title: 'Jump Low Barriers',
        hint: isMobile
          ? 'Swipe up or tap Jump to leap cleanly over the barrier.'
          : 'Press Space, W, or Arrow Up to leap cleanly over the barrier.',
      };
    case 'slide':
      return {
        title: 'Slide Under Signs',
        hint: isMobile
          ? 'Swipe down or tap Slide to roll smoothly under overhead arches.'
          : 'Press S or Arrow Down to roll smoothly under overhead arches.',
      };
    case 'collect_coins':
      return {
        title: 'Follow Coin Trails',
        hint: 'Collect sunlit coins to earn gear and chests in the Shop.',
      };
    case 'skateboard':
      return {
        title: 'Skateboard Shield',
        hint: isMobile
          ? 'Double-tap the screen (or tap Board) to gain a temporary extra Heart!'
          : 'Double-tap screen (or press E / Shift) to gain a temporary extra Heart!',
      };
    case 'dodge_train':
      return {
        title: 'Watch for Trains',
        hint: 'Step into the clear lane ahead as the commuter train arrives.',
      };
    case 'done':
      return {
        title: 'Ready for Infinity Way',
        hint: 'Awesome run! Head straight into the endless city loop.',
      };
  }
}

export function advanceTutorialStep(
  runner: RunnerState,
  event: 'lane' | 'jump' | 'slide' | 'coin' | 'skateboard' | 'distance',
): boolean {
  if (runner.tutorialStep === 'lane_switch' && event === 'lane') {
    runner.tutorialProgress += 1;
    if (runner.tutorialProgress >= 2) {
      runner.tutorialStep = 'jump';
      runner.tutorialProgress = 0;
      return true;
    }
  } else if (runner.tutorialStep === 'jump' && event === 'jump') {
    runner.tutorialStep = 'slide';
    runner.tutorialProgress = 0;
    return true;
  } else if (runner.tutorialStep === 'slide' && event === 'slide') {
    runner.tutorialStep = 'collect_coins';
    runner.tutorialProgress = 0;
    return true;
  } else if (runner.tutorialStep === 'collect_coins' && event === 'coin') {
    runner.tutorialProgress += 1;
    if (runner.tutorialProgress >= 5) {
      runner.tutorialStep = 'skateboard';
      runner.tutorialProgress = 0;
      return true;
    }
  } else if (runner.tutorialStep === 'skateboard' && event === 'skateboard') {
    runner.tutorialStep = 'dodge_train';
    runner.tutorialProgress = 0;
    return true;
  } else if (runner.tutorialStep === 'dodge_train' && event === 'distance') {
    if (runner.distance >= TUTORIAL_TARGET_DISTANCE) {
      runner.tutorialStep = 'done';
      return true;
    }
  }
  return false;
}

export function createInitialRunner(mode: 'tutorial' | 'infinity'): RunnerState {
  return {
    lane: 0,
    targetLane: 0,
    x: 0,
    y: 0,
    vy: 0,
    grounded: true,
    sliding: false,
    slideTimer: 0,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    slideBufferTimer: 0,
    baseHearts: 2,
    maxBaseHearts: 2,
    skateboardActive: false,
    skateboardTimer: 0,
    skateboardMaxDuration: 10,
    invulnTimer: 0,
    magnetTimer: 0,
    magnetMaxDuration: 9,
    distance: 0,
    coinsRun: 0,
    comboCount: 0,
    comboTimer: 0,
    speed: mode === 'tutorial' ? BASE_RUN_SPEED * 0.85 : BASE_RUN_SPEED,
    hitstopTimer: 0,
    cityTheme: 'modern',
    cityBlend: 0,
    runTime: 0,
    tutorialStep: mode === 'tutorial' ? 'lane_switch' : 'done',
    tutorialProgress: 0,
    lastLaneChangeAt: 0,
  };
}
