import {
  CharacterDef,
  CharacterId,
  ChestCategory,
  ChestDef,
  DiscountOffer,
  PlayerSave,
  ShoesDef,
  SkateboardDef,
} from './types';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'alex',
    name: 'Alex',
    role: 'All-Rounder Sprinter',
    unlockCost: 0,
    baseUpgradeCost: 75,
    maxLevel: 5,
    palette: {
      skin: '#e0b18c',
      hair: '#5c4028',
      jacket: '#2f7294',
      shirt: '#f4efe6',
      pants: '#586266',
      accent: '#d99b26',
      cap: '#c85a3f',
    },
    baseStats: {
      coinBonusPct: 0,
      magnetBonusM: 0.5,
      boardBonusSec: 0,
    },
  },
  {
    id: 'victor',
    name: 'Victor',
    role: 'Track Explorer',
    unlockCost: 110,
    baseUpgradeCost: 80,
    maxLevel: 5,
    palette: {
      skin: '#c9936a',
      hair: '#3e3229',
      jacket: '#437a4c',
      shirt: '#efe7d6',
      pants: '#6b5a47',
      accent: '#e0b03d',
    },
    baseStats: {
      coinBonusPct: 6,
      magnetBonusM: 0.8,
      boardBonusSec: 1.0,
    },
  },
  {
    id: 'enea',
    name: 'Enea',
    role: 'Skyline Glider',
    unlockCost: 135,
    baseUpgradeCost: 85,
    maxLevel: 5,
    palette: {
      skin: '#e8c09c',
      hair: '#875532',
      jacket: '#c85a3f',
      shirt: '#faf6ee',
      pants: '#446375',
      accent: '#4ea398',
      cap: '#f2e8d4',
    },
    baseStats: {
      coinBonusPct: 8,
      magnetBonusM: 0.4,
      boardBonusSec: 1.5,
    },
  },
  {
    id: 'vengil',
    name: 'Vengil',
    role: 'Coastal Cruiser',
    unlockCost: 165,
    baseUpgradeCost: 90,
    maxLevel: 5,
    palette: {
      skin: '#ad7a53',
      hair: '#362d24',
      jacket: '#d19228',
      shirt: '#f5f0e6',
      pants: '#3a5a4e',
      accent: '#c85a3f',
    },
    baseStats: {
      coinBonusPct: 12,
      magnetBonusM: 1.0,
      boardBonusSec: 1.8,
    },
  },
];

export const SKATEBOARDS: SkateboardDef[] = [
  {
    id: 'classic_maple',
    name: 'Classic Maple',
    description: 'Balanced natural deck for reliable shields.',
    price: 0,
    durationSec: 10,
    speedBonusPct: 4,
    deckColor: '#c9975b',
    trimColor: '#4e8a4f',
    wheelColor: '#c85a3f',
  },
  {
    id: 'bamboo_cruiser',
    name: 'Bamboo Cruiser',
    description: 'Flexible eco deck with extra glide time.',
    price: 120,
    durationSec: 12.5,
    speedBonusPct: 6,
    deckColor: '#d9be7a',
    trimColor: '#2c8a86',
    wheelColor: '#d99b26',
  },
  {
    id: 'river_cedar',
    name: 'River Cedar',
    description: 'Smooth carving rail with extended shield heart.',
    price: 190,
    durationSec: 14.5,
    speedBonusPct: 8,
    deckColor: '#9e5e3d',
    trimColor: '#367291',
    wheelColor: '#f2e8d4',
  },
  {
    id: 'aero_birch',
    name: 'Aero Birch',
    description: 'Future-line birch deck tuned for Infinity Way.',
    price: 260,
    durationSec: 17,
    speedBonusPct: 11,
    deckColor: '#ece5d6',
    trimColor: '#c85a3f',
    wheelColor: '#3b968e',
  },
];

export const SHOES: ShoesDef[] = [
  {
    id: 'trail_runners',
    name: 'Trail Runners',
    description: 'Light everyday grip for clean lane switches.',
    price: 0,
    jumpBonusPct: 0,
    coinMultiplierPct: 0,
    upperColor: '#f2ece0',
    soleColor: '#c9975b',
    stripeColor: '#367291',
  },
  {
    id: 'canyon_sneakers',
    name: 'Canyon Sneakers',
    description: 'Higher rebound foam for effortless barrier clears.',
    price: 105,
    jumpBonusPct: 6,
    coinMultiplierPct: 4,
    upperColor: '#c85a3f',
    soleColor: '#f4efe6',
    stripeColor: '#e0b03d',
  },
  {
    id: 'meadow_hightops',
    name: 'Meadow High-Tops',
    description: 'Ankle-support grip with steady coin bonus.',
    price: 175,
    jumpBonusPct: 9,
    coinMultiplierPct: 8,
    upperColor: '#437a4c',
    soleColor: '#efe7d6',
    stripeColor: '#c9975b',
  },
  {
    id: 'horizon_boots',
    name: 'Horizon Boots',
    description: 'Spring sole engineered for long high-speed arcs.',
    price: 245,
    jumpBonusPct: 13,
    coinMultiplierPct: 12,
    upperColor: '#2c6786',
    soleColor: '#f7f3ea',
    stripeColor: '#e8b42c',
  },
];

export const CHESTS: ChestDef[] = [
  {
    id: 'wooden',
    name: 'Wooden Trail Chest',
    subtitle: 'Everyday Coins & Board Packs',
    price: 60,
    accentColor: '#9e6b3f',
    boxColor: '#a6764c',
    trimColor: '#6b492c',
    odds: [
      { label: 'Coins (45–85)', type: 'coins_small', weight: 52, minAmount: 45, maxAmount: 85 },
      { label: 'Board Charges (+2)', type: 'board_charge', weight: 28, minAmount: 2, maxAmount: 2 },
      { label: 'Character Upgrade Token', type: 'upgrade_token', weight: 15, minAmount: 1, maxAmount: 1 },
      { label: 'Coin Jackpot (120–160)', type: 'coins_large', weight: 5, minAmount: 120, maxAmount: 160 },
    ],
  },
  {
    id: 'bronze',
    name: 'Sunlit Bronze Chest',
    subtitle: 'Stronger Rewards & Upgrade Tokens',
    price: 130,
    accentColor: '#c8872b',
    boxColor: '#cf9540',
    trimColor: '#7a521f',
    odds: [
      { label: 'Coins (95–155)', type: 'coins_small', weight: 38, minAmount: 95, maxAmount: 155 },
      { label: 'Board Charges (+3)', type: 'board_charge', weight: 26, minAmount: 3, maxAmount: 3 },
      { label: 'Upgrade Tokens (+2)', type: 'upgrade_token', weight: 22, minAmount: 2, maxAmount: 2 },
      { label: 'Gear Unlock / 190c', type: 'gear_unlock', weight: 14, minAmount: 190, maxAmount: 190 },
    ],
  },
  {
    id: 'emerald',
    name: 'Horizon Emerald Chest',
    subtitle: 'Premium Gear & Big Coin Bundles',
    price: 220,
    accentColor: '#367e54',
    boxColor: '#489166',
    trimColor: '#d99b26',
    odds: [
      { label: 'Coins (165–260)', type: 'coins_large', weight: 30, minAmount: 165, maxAmount: 260 },
      { label: 'Upgrade Tokens (+3)', type: 'upgrade_token', weight: 28, minAmount: 3, maxAmount: 3 },
      { label: 'Board Charges (+5)', type: 'board_charge', weight: 16, minAmount: 5, maxAmount: 5 },
      { label: 'Gear Unlock / 280c', type: 'gear_unlock', weight: 26, minAmount: 280, maxAmount: 280 },
    ],
  },
];

export function getCharacterDef(id: CharacterId): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

export function getSkateboardDef(id: string): SkateboardDef {
  return SKATEBOARDS.find((b) => b.id === id) ?? SKATEBOARDS[0];
}

export function getShoesDef(id: string): ShoesDef {
  return SHOES.find((s) => s.id === id) ?? SHOES[0];
}

export function getChestDef(id: ChestCategory): ChestDef {
  return CHESTS.find((c) => c.id === id) ?? CHESTS[0];
}

export function getCharacterUpgradeCost(def: CharacterDef, currentLevel: number): number {
  return Math.round(def.baseUpgradeCost * (1 + (currentLevel - 1) * 0.45));
}

export function getActiveDiscounts(seed: number): DiscountOffer[] {
  const chestPool: ChestCategory[] = ['wooden', 'bronze', 'emerald'];
  const boardPool = SKATEBOARDS.filter((b) => b.price > 0);
  const shoesPool = SHOES.filter((s) => s.price > 0);

  const chestId = chestPool[Math.abs(seed) % chestPool.length];
  const board = boardPool[Math.abs(seed * 7 + 1) % boardPool.length];
  const shoes = shoesPool[Math.abs(seed * 13 + 2) % shoesPool.length];

  return [
    { targetType: 'chest', targetId: chestId, percentOff: 20, label: '20% Off' },
    { targetType: 'board', targetId: board.id, percentOff: 25, label: '25% Off' },
    { targetType: 'shoes', targetId: shoes.id, percentOff: 15, label: '15% Off' },
  ];
}

export function getDiscountedPrice(
  basePrice: number,
  targetType: DiscountOffer['targetType'],
  targetId: string,
  offers: DiscountOffer[],
): { price: number; percentOff: number } {
  const offer = offers.find((o) => o.targetType === targetType && o.targetId === targetId);
  if (!offer || basePrice <= 0) {
    return { price: basePrice, percentOff: 0 };
  }
  const discounted = Math.max(15, Math.round((basePrice * (100 - offer.percentOff)) / 100));
  return { price: discounted, percentOff: offer.percentOff };
}

export function computeEffectiveStats(save: PlayerSave): {
  skateboardDuration: number;
  jumpMultiplier: number;
  coinMultiplier: number;
  magnetRadius: number;
  speedBonusPct: number;
} {
  const charDef = getCharacterDef(save.selectedCharacter);
  const level = Math.max(1, save.characterLevels[save.selectedCharacter] ?? 1);
  const board = getSkateboardDef(save.equippedBoard);
  const shoes = getShoesDef(save.equippedShoes);

  const levelSteps = level - 1;
  return {
    skateboardDuration: board.durationSec + charDef.baseStats.boardBonusSec + levelSteps * 0.9,
    jumpMultiplier: 1 + (shoes.jumpBonusPct + levelSteps * 1.5) / 100,
    coinMultiplier: 1 + (charDef.baseStats.coinBonusPct + shoes.coinMultiplierPct + levelSteps * 5) / 100,
    magnetRadius: 5.5 + charDef.baseStats.magnetBonusM + levelSteps * 0.65,
    speedBonusPct: board.speedBonusPct,
  };
}
