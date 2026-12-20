import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateSkateboard,
  advanceTutorialStep,
  checkObstacleCollision,
  computeCityPhase,
  createInitialRunner,
  getTutorialInstruction,
  laneToWorldX,
  planInfinitySection,
  resolveCollision,
  stepPickupMagnet,
  stepRunnerPhysics,
} from './engineMath';
import { CHESTS, getActiveDiscounts, getDiscountedPrice } from './catalog';
import {
  buyCharacter,
  createDefaultSave,
  openChest,
  recordRunResult,
  upgradeCharacter,
  validateCatalogIntegrity,
} from './storage';
import { ObstacleEntity, PickupEntity } from './types';

test('chest probability tables each sum to 100%', () => {
  assert.equal(validateCatalogIntegrity(), true);
  for (const chest of CHESTS) {
    const sum = chest.odds.reduce((acc, o) => acc + o.weight, 0);
    assert.equal(sum, 100);
  }
});

test('city phase transitions smoothly between modern and future cities', () => {
  const start = computeCityPhase(10);
  assert.equal(start.cityTheme, 'modern');
  assert.equal(start.cityBlend, 0);

  const mid = computeCityPhase(460);
  assert.equal(mid.cityTheme, 'future');
  assert.equal(mid.cityBlend, 1);

  const blend = computeCityPhase(350);
  assert.ok(blend.cityBlend > 0 && blend.cityBlend < 1);
});

test('runner jump and landing physics work with coyote time and input buffering', () => {
  const runner = createInitialRunner('infinity');
  runner.jumpBufferTimer = 0.1;
  const step1 = stepRunnerPhysics(runner, 0.016, 1.0);
  assert.equal(step1.jumped, true);
  assert.equal(runner.grounded, false);
  assert.ok(runner.y > 0);

  // Advance until landed
  let landed = false;
  for (let i = 0; i < 80; i++) {
    const res = stepRunnerPhysics(runner, 0.02, 1.0);
    if (res.landed) {
      landed = true;
      break;
    }
  }
  assert.equal(landed, true);
  assert.equal(runner.y, 0);
  assert.equal(runner.grounded, true);
});

test('double-tap skateboard activation grants temporary extra heart shield', () => {
  const runner = createInitialRunner('infinity');
  const obs: ObstacleEntity = {
    id: 1,
    kind: 'low_barrier',
    lane: 0,
    z: 0,
    length: 1.0,
    speed: 0,
    height: 1.15,
    bottomY: 0,
    hit: false,
    cleared: false,
    cityTheme: 'modern',
    colorVariant: 0,
  };

  const act = activateSkateboard(runner, 10, 2);
  assert.equal(act.activated, true);
  assert.equal(runner.skateboardActive, true);
  assert.equal(runner.baseHearts, 2);

  assert.equal(checkObstacleCollision(runner, obs), true);
  const outcome = resolveCollision(runner, obs);
  assert.equal(outcome, 'shield_absorbed');
  assert.equal(runner.skateboardActive, false);
  assert.equal(runner.baseHearts, 2);
  assert.ok(runner.invulnTimer > 1.0);
});

test('sliding avoids overhead sign collisions cleanly', () => {
  const runner = createInitialRunner('infinity');
  const sign: ObstacleEntity = {
    id: 2,
    kind: 'overhead_sign',
    lane: 0,
    z: 0,
    length: 0.9,
    speed: 0,
    height: 1.2,
    bottomY: 1.25,
    hit: false,
    cleared: false,
    cityTheme: 'modern',
    colorVariant: 0,
  };
  assert.equal(checkObstacleCollision(runner, sign), true);

  runner.sliding = true;
  assert.equal(checkObstacleCollision(runner, sign), false);
});

test('infinity way alternates coin-only stretches with no incoming trains', () => {
  const rng = { seed: 42 };
  const intro = planInfinitySection(0, 0, rng);
  assert.equal(intro.obstacles.length, 0);
  assert.ok(intro.pickups.length >= 6);

  const coinMeadow = planInfinitySection(1, 50, rng);
  assert.equal(coinMeadow.type, 'coin_meadow');
  assert.equal(coinMeadow.obstacles.length, 0);
  assert.ok(coinMeadow.pickups.length >= 8);

  const trainSection = planInfinitySection(4, 240, rng);
  assert.ok(trainSection.length >= 50);
  // Every generated section has coins to collect
  assert.ok(trainSection.pickups.length > 0);
});

test('coin magnet pulls nearby coins into runner', () => {
  const runner = createInitialRunner('infinity');
  runner.magnetTimer = 5;
  const coin: PickupEntity = {
    id: 1,
    kind: 'coin',
    lane: 1,
    x: laneToWorldX(1),
    y: 1,
    z: -1.5,
    collected: false,
    phase: 0,
  };
  const startX = coin.x;
  const collected = stepPickupMagnet(runner, coin, 0.05, 7);
  assert.equal(collected, false);
  assert.ok(coin.x < startX);
});

test('tutorial progression advances through core lessons', () => {
  const runner = createInitialRunner('tutorial');
  assert.equal(runner.tutorialStep, 'lane_switch');
  advanceTutorialStep(runner, 'lane');
  advanceTutorialStep(runner, 'lane');
  assert.equal(runner.tutorialStep, 'jump');
  advanceTutorialStep(runner, 'jump');
  assert.equal(runner.tutorialStep, 'slide');
  advanceTutorialStep(runner, 'slide');
  assert.equal(runner.tutorialStep, 'collect_coins');
  for (let i = 0; i < 5; i++) advanceTutorialStep(runner, 'coin');
  assert.equal(runner.tutorialStep, 'skateboard');
  advanceTutorialStep(runner, 'skateboard');
  assert.equal(runner.tutorialStep, 'dodge_train');
});

test('shop purchases, upgrades, discounts, chests, and high scores work cleanly', () => {
  let save = createDefaultSave();
  save.coins = 500;

  const offers = getActiveDiscounts(save.discountSeed);
  assert.equal(offers.length, 3);
  const disc = getDiscountedPrice(100, offers[0].targetType, offers[0].targetId, offers);
  assert.ok(disc.price < 100);

  const afterBuy = buyCharacter(save, 'victor');
  assert.ok(afterBuy !== null);
  save = afterBuy;
  assert.equal(save.selectedCharacter, 'victor');
  assert.ok(save.unlockedCharacters.includes('victor'));

  const afterUpgrade = upgradeCharacter(save, 'victor');
  assert.ok(afterUpgrade !== null);
  save = afterUpgrade;
  assert.equal(save.characterLevels.victor, 2);

  const chestRes = openChest(save, 'wooden', 0.1, 0.5);
  assert.ok(chestRes !== null);
  save = chestRes.nextSave;
  assert.equal(save.chestsOpened, 1);

  const runRes = recordRunResult(save, {
    id: 'r1',
    mode: 'infinity',
    distance: 420,
    coins: 35,
    characterId: 'victor',
    cityReached: 'future',
    outcome: 'crash',
    dateIso: '2026-12-20T00:00:00Z',
  });
  assert.equal(runRes.isNewBest, true);
  assert.equal(runRes.nextSave.highDistance, 420);
  assert.equal(runRes.nextSave.runHistory.length, 1);
});

test('control mode defaults to computer and updates tutorial instructions', () => {
  const save = createDefaultSave();
  assert.equal(save.settings.controlMode, 'computer');

  const pcHint = getTutorialInstruction('jump', 'computer');
  assert.match(pcHint.hint, /Space/i);

  const mobileHint = getTutorialInstruction('jump', 'mobile');
  assert.match(mobileHint.hint, /Swipe|tap/i);

  const mobileBoard = getTutorialInstruction('skateboard', 'mobile');
  assert.match(mobileBoard.hint, /Board|Double-tap/i);
});
