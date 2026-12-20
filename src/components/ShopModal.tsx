import { useState } from 'react';
import { X, Tag, Check, Gift } from 'lucide-react';
import {
  CHARACTERS,
  CHESTS,
  SHOES,
  SKATEBOARDS,
  getActiveDiscounts,
  getCharacterUpgradeCost,
  getDiscountedPrice,
} from '../game/catalog';
import {
  CharacterId,
  ChestCategory,
  ChestOpenResult,
  PlayerSave,
} from '../game/types';
import { CoinIcon, SkateboardIcon } from './Icons';

type ShopTab = 'chests' | 'upgrades' | 'boards' | 'shoes';

interface ShopModalProps {
  save: PlayerSave;
  lastChestReward: ChestOpenResult | null;
  onDismissReward: () => void;
  onClose: () => void;
  onOpenChest: (id: ChestCategory) => void;
  onUpgradeCharacter: (id: CharacterId) => void;
  onBuyOrEquipBoard: (id: string) => void;
  onBuyOrEquipShoes: (id: string) => void;
  onBuyBoardChargePack: () => void;
}

export function ShopModal({
  save,
  lastChestReward,
  onDismissReward,
  onClose,
  onOpenChest,
  onUpgradeCharacter,
  onBuyOrEquipBoard,
  onBuyOrEquipShoes,
  onBuyBoardChargePack,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('chests');
  const offers = getActiveDiscounts(save.discountSeed);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#3d352d]/42">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-title"
        className="sun-surface rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#8b7355]/20">
          <div>
            <h2 id="shop-title" className="font-display text-3xl font-bold text-[#332d26]">
              Sunway Shop
            </h2>
            <p className="text-xs text-[#6e5d48]">
              Medium prices with rotating run discounts · Chest odds shown transparently
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="sun-surface-warm rounded-lg px-3.5 py-1.5 flex items-center gap-2">
              <CoinIcon size={18} />
              <span className="font-mono-num font-bold text-[#332d26]">{save.coins}</span>
            </div>
            <button
              type="button"
              aria-label="Close shop"
              onClick={onClose}
              className="sun-btn-ghost w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-[#8b7355]/15 flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              ['chests', 'Chests'],
              ['upgrades', 'Character Upgrades'],
              ['boards', 'Skateboards'],
              ['shoes', 'Skateboard Shoes'],
            ] as Array<[ShopTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-[#2e5e3f] text-[#f7f3ea]'
                  : 'text-[#5c4938] hover:bg-[#e8e0cf]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Chest Reward Banner */}
        {lastChestReward && (
          <div className="mx-6 mt-4 rounded-xl bg-[#f3e4bd] border border-[#c9952a]/40 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Gift className="w-6 h-6 text-[#9e6b14] shrink-0" />
              <div>
                <div className="text-xs font-semibold text-[#7a521f]">Chest Reward Revealed!</div>
                <div className="font-display text-2xl font-bold text-[#332d26]">
                  {lastChestReward.rewardLabel}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissReward}
              className="sun-btn-ghost px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Awesome
            </button>
          </div>
        )}

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto sun-scroll flex-1">
          {tab === 'chests' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {CHESTS.map((chest) => {
                  const deal = getDiscountedPrice(chest.price, 'chest', chest.id, offers);
                  const canAfford = save.coins >= deal.price;
                  return (
                    <div
                      key={chest.id}
                      className="rounded-xl p-4 bg-[#f4efe4] border border-[#8b7355]/25 flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className="w-12 h-10 rounded-lg border-2 flex items-center justify-center shrink-0"
                          style={{ backgroundColor: chest.boxColor, borderColor: chest.trimColor }}
                          aria-hidden="true"
                        >
                          <div className="w-4 h-3 rounded-sm bg-[#f2c14e] border border-[#7a521f]" />
                        </div>
                        {deal.percentOff > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#a6462e]">
                            <Tag className="w-3.5 h-3.5" />
                            {deal.percentOff}% Off
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-display text-2xl font-bold text-[#332d26]">
                          {chest.name}
                        </h3>
                        <p className="text-xs text-[#6e5d48]">{chest.subtitle}</p>
                      </div>

                      <div className="bg-[#f7f3ea] rounded-lg p-2.5 border border-[#8b7355]/15 space-y-1">
                        <div className="text-[10px] font-semibold text-[#6e5d48] tracking-wide">
                          REWARD ODDS
                        </div>
                        {chest.odds.map((o) => (
                          <div key={o.label} className="flex items-center justify-between text-xs">
                            <span className="text-[#4a4239]">{o.label}</span>
                            <span className="font-mono-num font-semibold text-[#5c4938]">
                              {o.weight}%
                            </span>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onOpenChest(chest.id)}
                        className="sun-btn-primary mt-auto py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CoinIcon size={16} />
                        <span>
                          Open · {deal.price}
                          {deal.percentOff > 0 && (
                            <span className="line-through opacity-75 ml-2 font-normal">
                              <span className="sr-only"> was </span>
                              {chest.price}
                            </span>
                          )}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Quick Board Charge Bundle */}
              <div className="rounded-xl p-4 bg-[#efe9dc] border border-[#8b7355]/25 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <SkateboardIcon size={28} />
                  <div>
                    <div className="font-semibold text-[#332d26]">
                      Skateboard Charge Pack (+3 Charges)
                    </div>
                    <div className="text-xs text-[#6e5d48]">
                      Currently held: <span className="font-mono-num font-semibold">{save.boardCharges}</span> charges
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={save.coins < 55}
                  onClick={onBuyBoardChargePack}
                  className="sun-btn-secondary py-2 px-4 rounded-lg text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <CoinIcon size={16} />
                  <span>Buy Pack · 55</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CHARACTERS.map((char) => {
                const unlocked = save.unlockedCharacters.includes(char.id);
                const level = save.characterLevels[char.id] ?? 1;
                const tokens = save.characterTokens[char.id] ?? 0;
                const cost = getCharacterUpgradeCost(char, level);
                const maxed = level >= char.maxLevel;
                const canAfford = unlocked && !maxed && (tokens >= 2 || save.coins >= cost);

                return (
                  <div
                    key={char.id}
                    className="rounded-xl p-4 bg-[#f4efe4] border border-[#8b7355]/22 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-display text-2xl font-bold text-[#332d26]">
                        {char.name} <span className="text-base font-medium text-[#6e5d48]">· Lv.{level}</span>
                      </div>
                      <div className="text-xs text-[#6e5d48] mt-0.5">
                        {unlocked
                          ? `Tokens: ${tokens} · +5% coins & +0.9s board per level`
                          : 'Unlock in Character Selection first'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradeCharacter(char.id)}
                      className="sun-btn-secondary py-2 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {maxed
                        ? 'Max Level'
                        : !unlocked
                          ? 'Locked'
                          : tokens >= 2
                            ? 'Upgrade (2 Tokens)'
                            : `Upgrade · ${cost}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'boards' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SKATEBOARDS.map((board) => {
                const owned = save.ownedBoards.includes(board.id);
                const equipped = save.equippedBoard === board.id;
                const deal = getDiscountedPrice(board.price, 'board', board.id, offers);
                return (
                  <div
                    key={board.id}
                    className="rounded-xl p-4 bg-[#f4efe4] border border-[#8b7355]/22 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-10 h-4 rounded-full border border-[#5c4328]/40 inline-block"
                          style={{ backgroundColor: board.deckColor }}
                        />
                        <h3 className="font-display text-2xl font-bold text-[#332d26]">
                          {board.name}
                        </h3>
                      </div>
                      {!owned && deal.percentOff > 0 && (
                        <span className="text-xs font-semibold text-[#a6462e]">
                          {deal.percentOff}% Off
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6e5d48]">{board.description}</p>
                    <div className="text-xs font-medium text-[#4a4239]">
                      Duration: <strong className="font-mono-num">{board.durationSec}s</strong>
                      <span className="mx-2 text-[#9c8c78]">·</span>
                      Speed Bonus: <strong className="font-mono-num">+{board.speedBonusPct}%</strong>
                    </div>
                    <button
                      type="button"
                      disabled={!owned && save.coins < deal.price}
                      onClick={() => onBuyOrEquipBoard(board.id)}
                      className={`mt-auto py-2 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        equipped
                          ? 'bg-[#2e5e3f] text-[#f7f3ea]'
                          : owned
                            ? 'sun-btn-ghost'
                            : 'sun-btn-primary'
                      }`}
                    >
                      {equipped && <Check className="w-4 h-4" />}
                      {!owned && <CoinIcon size={16} />}
                      <span>
                        {equipped
                          ? 'Equipped'
                          : owned
                            ? 'Equip'
                            : `Buy · ${deal.price}`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'shoes' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SHOES.map((shoe) => {
                const owned = save.ownedShoes.includes(shoe.id);
                const equipped = save.equippedShoes === shoe.id;
                const deal = getDiscountedPrice(shoe.price, 'shoes', shoe.id, offers);
                return (
                  <div
                    key={shoe.id}
                    className="rounded-xl p-4 bg-[#f4efe4] border border-[#8b7355]/22 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-8 h-6 rounded-md border border-[#5c4328]/35 inline-block"
                          style={{ backgroundColor: shoe.upperColor, borderBottomWidth: 5, borderBottomColor: shoe.soleColor }}
                        />
                        <h3 className="font-display text-2xl font-bold text-[#332d26]">
                          {shoe.name}
                        </h3>
                      </div>
                      {!owned && deal.percentOff > 0 && (
                        <span className="text-xs font-semibold text-[#a6462e]">
                          {deal.percentOff}% Off
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6e5d48]">{shoe.description}</p>
                    <div className="text-xs font-medium text-[#4a4239]">
                      Jump Height: <strong className="font-mono-num">+{shoe.jumpBonusPct}%</strong>
                      <span className="mx-2 text-[#9c8c78]">·</span>
                      Coins: <strong className="font-mono-num">+{shoe.coinMultiplierPct}%</strong>
                    </div>
                    <button
                      type="button"
                      disabled={!owned && save.coins < deal.price}
                      onClick={() => onBuyOrEquipShoes(shoe.id)}
                      className={`mt-auto py-2 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        equipped
                          ? 'bg-[#2e5e3f] text-[#f7f3ea]'
                          : owned
                            ? 'sun-btn-ghost'
                            : 'sun-btn-primary'
                      }`}
                    >
                      {equipped && <Check className="w-4 h-4" />}
                      {!owned && <CoinIcon size={16} />}
                      <span>
                        {equipped
                          ? 'Equipped'
                          : owned
                            ? 'Equip'
                            : `Buy · ${deal.price}`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
