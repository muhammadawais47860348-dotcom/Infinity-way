import {
  CHARACTERS,
  CHESTS,
  SHOES,
  SKATEBOARDS,
  getActiveDiscounts,
  getCharacterDef,
  getCharacterUpgradeCost,
  getChestDef,
  getDiscountedPrice,
} from './catalog';
import {
  CharacterId,
  ChestCategory,
  ChestOpenResult,
  GameSettings,
  PlayerSave,
  RunRecord,
} from './types';

const STORAGE_KEY = 'sunway_runner_save_v1';

export function createDefaultSave(): PlayerSave {
  return {
    coins: 260,
    highDistance: 0,
    totalRuns: 0,
    totalDistance: 0,
    chestsOpened: 0,
    tutorialCompleted: false,
    selectedCharacter: 'alex',
    unlockedCharacters: ['alex'],
    characterLevels: {
      alex: 1,
      victor: 1,
      enea: 1,
      vengil: 1,
    },
    characterTokens: {
      alex: 0,
      victor: 0,
      enea: 0,
      vengil: 0,
    },
    ownedBoards: ['classic_maple'],
    equippedBoard: 'classic_maple',
    ownedShoes: ['trail_runners'],
    equippedShoes: 'trail_runners',
    boardCharges: 5,
    discountSeed: 1,
    runHistory: [],
    settings: {
      muted: false,
      sfxVolume: 0.75,
      graphicsQuality: 'auto',
      cameraShake: true,
      laneGuides: true,
      controlMode: 'computer',
    },
  };
}

export function loadSave(): PlayerSave {
  const fallback = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const merged: PlayerSave = {
      ...fallback,
      ...parsed,
      characterLevels: { ...fallback.characterLevels, ...(parsed.characterLevels ?? {}) },
      characterTokens: { ...fallback.characterTokens, ...(parsed.characterTokens ?? {}) },
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
        controlMode: parsed.settings?.controlMode === 'mobile' ? 'mobile' : 'computer',
      },
      unlockedCharacters: Array.isArray(parsed.unlockedCharacters) && parsed.unlockedCharacters.length > 0
        ? parsed.unlockedCharacters
        : fallback.unlockedCharacters,
      ownedBoards: Array.isArray(parsed.ownedBoards) && parsed.ownedBoards.length > 0
        ? parsed.ownedBoards
        : fallback.ownedBoards,
      ownedShoes: Array.isArray(parsed.ownedShoes) && parsed.ownedShoes.length > 0
        ? parsed.ownedShoes
        : fallback.ownedShoes,
      runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory.slice(0, 20) : [],
    };
    if (!merged.unlockedCharacters.includes(merged.selectedCharacter)) {
      merged.selectedCharacter = 'alex';
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function persistSave(save: PlayerSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or sandbox errors cleanly
  }
}

export function recordRunResult(save: PlayerSave, record: RunRecord): {
  nextSave: PlayerSave;
  isNewBest: boolean;
} {
  const isNewBest = record.mode === 'infinity' && record.distance > save.highDistance;
  const nextHigh = isNewBest ? record.distance : save.highDistance;
  const history = [record, ...save.runHistory].slice(0, 15);
  const nextSave: PlayerSave = {
    ...save,
    coins: save.coins + record.coins,
    highDistance: nextHigh,
    totalRuns: save.totalRuns + 1,
    totalDistance: save.totalDistance + record.distance,
    tutorialCompleted: save.tutorialCompleted || record.outcome === 'tutorial_complete',
    runHistory: history,
    discountSeed: (save.totalRuns + 1) % 3 === 0 ? save.discountSeed + 1 : save.discountSeed,
  };
  return { nextSave, isNewBest };
}

export function buyCharacter(save: PlayerSave, id: CharacterId): PlayerSave | null {
  const def = getCharacterDef(id);
  if (save.unlockedCharacters.includes(id)) return null;
  if (save.coins < def.unlockCost) return null;
  return {
    ...save,
    coins: save.coins - def.unlockCost,
    unlockedCharacters: [...save.unlockedCharacters, id],
    selectedCharacter: id,
  };
}

export function upgradeCharacter(save: PlayerSave, id: CharacterId): PlayerSave | null {
  if (!save.unlockedCharacters.includes(id)) return null;
  const def = getCharacterDef(id);
  const currentLevel = save.characterLevels[id] ?? 1;
  if (currentLevel >= def.maxLevel) return null;

  const tokens = save.characterTokens[id] ?? 0;
  if (tokens >= 2) {
    return {
      ...save,
      characterTokens: { ...save.characterTokens, [id]: tokens - 2 },
      characterLevels: { ...save.characterLevels, [id]: currentLevel + 1 },
    };
  }

  const cost = getCharacterUpgradeCost(def, currentLevel);
  if (save.coins < cost) return null;
  return {
    ...save,
    coins: save.coins - cost,
    characterLevels: { ...save.characterLevels, [id]: currentLevel + 1 },
  };
}

export function buyOrEquipBoard(save: PlayerSave, boardId: string): PlayerSave | null {
  const def = SKATEBOARDS.find((b) => b.id === boardId);
  if (!def) return null;
  if (save.ownedBoards.includes(boardId)) {
    return { ...save, equippedBoard: boardId };
  }
  const offers = getActiveDiscounts(save.discountSeed);
  const { price } = getDiscountedPrice(def.price, 'board', boardId, offers);
  if (save.coins < price) return null;
  return {
    ...save,
    coins: save.coins - price,
    ownedBoards: [...save.ownedBoards, boardId],
    equippedBoard: boardId,
  };
}

export function buyOrEquipShoes(save: PlayerSave, shoesId: string): PlayerSave | null {
  const def = SHOES.find((s) => s.id === shoesId);
  if (!def) return null;
  if (save.ownedShoes.includes(shoesId)) {
    return { ...save, equippedShoes: shoesId };
  }
  const offers = getActiveDiscounts(save.discountSeed);
  const { price } = getDiscountedPrice(def.price, 'shoes', shoesId, offers);
  if (save.coins < price) return null;
  return {
    ...save,
    coins: save.coins - price,
    ownedShoes: [...save.ownedShoes, shoesId],
    equippedShoes: shoesId,
  };
}

export function openChest(
  save: PlayerSave,
  chestId: ChestCategory,
  rngValue = Math.random(),
  rngSubValue = Math.random(),
): { nextSave: PlayerSave; result: ChestOpenResult } | null {
  const def = getChestDef(chestId);
  const offers = getActiveDiscounts(save.discountSeed);
  const { price } = getDiscountedPrice(def.price, 'chest', chestId, offers);
  if (save.coins < price) return null;

  const totalWeight = def.odds.reduce((acc, o) => acc + o.weight, 0);
  let pick = rngValue * totalWeight;
  let chosen = def.odds[0];
  for (const entry of def.odds) {
    pick -= entry.weight;
    if (pick <= 0) {
      chosen = entry;
      break;
    }
  }

  let nextSave: PlayerSave = {
    ...save,
    coins: save.coins - price,
    chestsOpened: save.chestsOpened + 1,
  };

  let coinsAwarded = 0;
  let boardChargesAwarded = 0;
  let tokenCharacterId: CharacterId | undefined;
  let tokensAwarded = 0;
  let unlockedGearName: string | undefined;
  let rewardLabel = chosen.label;

  if (chosen.type === 'coins_small' || chosen.type === 'coins_large') {
    coinsAwarded = Math.round(
      chosen.minAmount + (chosen.maxAmount - chosen.minAmount) * rngSubValue,
    );
    nextSave.coins += coinsAwarded;
    rewardLabel = `${coinsAwarded} Coins`;
  } else if (chosen.type === 'board_charge') {
    boardChargesAwarded = chosen.minAmount;
    nextSave.boardCharges += boardChargesAwarded;
    rewardLabel = `+${boardChargesAwarded} Skateboard Charges`;
  } else if (chosen.type === 'upgrade_token') {
    const idx = Math.floor(rngSubValue * CHARACTERS.length) % CHARACTERS.length;
    tokenCharacterId = CHARACTERS[idx].id;
    tokensAwarded = chosen.minAmount;
    nextSave.characterTokens = {
      ...nextSave.characterTokens,
      [tokenCharacterId]: (nextSave.characterTokens[tokenCharacterId] ?? 0) + tokensAwarded,
    };
    rewardLabel = `+${tokensAwarded} ${CHARACTERS[idx].name} Token${tokensAwarded > 1 ? 's' : ''}`;
  } else if (chosen.type === 'gear_unlock') {
    const lockedBoards = SKATEBOARDS.filter((b) => !nextSave.ownedBoards.includes(b.id));
    const lockedShoes = SHOES.filter((s) => !nextSave.ownedShoes.includes(s.id));
    if (lockedBoards.length > 0 && (lockedShoes.length === 0 || rngSubValue < 0.5)) {
      const gear = lockedBoards[0];
      nextSave.ownedBoards = [...nextSave.ownedBoards, gear.id];
      nextSave.equippedBoard = gear.id;
      unlockedGearName = gear.name;
      rewardLabel = `Unlocked ${gear.name}`;
    } else if (lockedShoes.length > 0) {
      const gear = lockedShoes[0];
      nextSave.ownedShoes = [...nextSave.ownedShoes, gear.id];
      nextSave.equippedShoes = gear.id;
      unlockedGearName = gear.name;
      rewardLabel = `Unlocked ${gear.name}`;
    } else {
      coinsAwarded = chosen.maxAmount;
      nextSave.coins += coinsAwarded;
      rewardLabel = `${coinsAwarded} Coins (All gear owned)`;
    }
  }

  return {
    nextSave,
    result: {
      chestId,
      rewardLabel,
      rewardType: chosen.type,
      coinsAwarded,
      boardChargesAwarded,
      tokenCharacterId,
      tokensAwarded,
      unlockedGearName,
    },
  };
}

export function updateSettings(save: PlayerSave, patch: Partial<GameSettings>): PlayerSave {
  return {
    ...save,
    settings: { ...save.settings, ...patch },
  };
}

export function validateCatalogIntegrity(): boolean {
  return CHESTS.every((c) => c.odds.reduce((s, o) => s + o.weight, 0) === 100);
}
