import { X, ArrowUpCircle, Check } from 'lucide-react';
import { CHARACTERS, getCharacterUpgradeCost } from '../game/catalog';
import { CharacterId, PlayerSave } from '../game/types';
import { CoinIcon } from './Icons';

interface CharacterModalProps {
  save: PlayerSave;
  onClose: () => void;
  onSelect: (id: CharacterId) => void;
  onBuy: (id: CharacterId) => void;
  onUpgrade: (id: CharacterId) => void;
}

export function CharacterModal({
  save,
  onClose,
  onSelect,
  onBuy,
  onUpgrade,
}: CharacterModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#3d352d]/42">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="char-modal-title"
        className="sun-surface rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#8b7355]/20">
          <div>
            <h2 id="char-modal-title" className="font-display text-3xl font-bold text-[#332d26]">
              Character Selection
            </h2>
            <p className="text-xs text-[#6e5d48]">
              Choose and upgrade your runner · Coins: <span className="font-mono-num font-semibold text-[#332d26]">{save.coins}</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Close character selection"
            onClick={onClose}
            className="sun-btn-ghost w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto sun-scroll grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CHARACTERS.map((char) => {
            const unlocked = save.unlockedCharacters.includes(char.id);
            const selected = save.selectedCharacter === char.id;
            const level = save.characterLevels[char.id] ?? 1;
            const tokens = save.characterTokens[char.id] ?? 0;
            const upgradeCost = getCharacterUpgradeCost(char, level);
            const canUpgrade =
              unlocked &&
              level < char.maxLevel &&
              (tokens >= 2 || save.coins >= upgradeCost);

            return (
              <div
                key={char.id}
                className={`rounded-xl p-4 flex flex-col gap-3 border transition-colors ${
                  selected
                    ? 'bg-[#efe6d2] border-[#2e5e3f]'
                    : 'bg-[#f4efe4] border-[#8b7355]/22'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  {/* Stylized portrait swatch matching 3D rig palette */}
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center border border-[#5c4938]/20 shrink-0"
                    style={{ backgroundColor: char.palette.jacket }}
                    aria-hidden="true"
                  >
                    <svg width="38" height="38" viewBox="0 0 38 38">
                      <circle cx="19" cy="14" r="7.5" fill={char.palette.skin} />
                      <path
                        d="M11.5 13.5 A7.5 7.5 0 0 1 26.5 13.5"
                        fill={char.palette.cap ?? char.palette.hair}
                      />
                      <path
                        d="M8 34c0-6.5 4.8-10.5 11-10.5S30 27.5 30 34"
                        fill={char.palette.shirt}
                      />
                      <rect x="13" y="24" width="12" height="3" rx="1.5" fill={char.palette.accent} />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold text-[#332d26] leading-tight">
                        {char.name}
                      </h3>
                      <span className="text-xs font-semibold text-[#5c4938] whitespace-nowrap">
                        Lv. {level}/{char.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#6e5d48]">{char.role}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-[#f7f3ea] rounded-lg p-2 border border-[#8b7355]/15">
                  <div>
                    <div className="text-[10px] font-semibold text-[#6e5d48]">COIN BONUS</div>
                    <div className="font-mono-num text-xs font-semibold text-[#332d26]">
                      +{char.baseStats.coinBonusPct + (level - 1) * 5}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-[#6e5d48]">MAGNET</div>
                    <div className="font-mono-num text-xs font-semibold text-[#332d26]">
                      +{(char.baseStats.magnetBonusM + (level - 1) * 0.65).toFixed(1)}m
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-[#6e5d48]">BOARD</div>
                    <div className="font-mono-num text-xs font-semibold text-[#332d26]">
                      +{(char.baseStats.boardBonusSec + (level - 1) * 0.9).toFixed(1)}s
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-auto">
                  {!unlocked ? (
                    <button
                      type="button"
                      disabled={save.coins < char.unlockCost}
                      onClick={() => onBuy(char.id)}
                      className="sun-btn-primary flex-1 py-2 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <CoinIcon size={16} />
                      <span>Unlock · {char.unlockCost}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelect(char.id)}
                        className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          selected
                            ? 'bg-[#2e5e3f] text-[#f7f3ea]'
                            : 'sun-btn-ghost'
                        }`}
                      >
                        {selected && <Check className="w-4 h-4" />}
                        <span>{selected ? 'Selected' : 'Select'}</span>
                      </button>
                      {level < char.maxLevel && (
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onUpgrade(char.id)}
                          className="sun-btn-secondary py-2 px-3 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          <span>{tokens >= 2 ? 'Use 2 Tokens' : `Up · ${upgradeCost}`}</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
