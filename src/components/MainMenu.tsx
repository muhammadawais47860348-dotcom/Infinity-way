import { ShoppingBag, Settings, Users, Trophy } from 'lucide-react';
import { getCharacterDef } from '../game/catalog';
import { GameMode, PlayerSave } from '../game/types';
import { CoinIcon, SunwayTitleLockup } from './Icons';

interface MainMenuProps {
  save: PlayerSave;
  onStart: (mode: GameMode) => void;
  onOpenCharacters: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onOpenScoreboard: () => void;
}

export function MainMenu({
  save,
  onStart,
  onOpenCharacters,
  onOpenShop,
  onOpenSettings,
  onOpenScoreboard,
}: MainMenuProps) {
  const activeChar = getCharacterDef(save.selectedCharacter);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Top-left quick access cluster (Character Selection, Shop, Settings, Scores) + Top-right coins */}
      <div className="flex items-start justify-between gap-4">
        <nav
          aria-label="Game menu shortcuts"
          className="pointer-events-auto flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={onOpenCharacters}
            className="sun-btn-ghost flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#2c6786]" />
            <span>Characters</span>
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="sun-btn-ghost flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#c85a3f]" />
            <span>Shop</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="sun-btn-ghost flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#5c4938]" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={onOpenScoreboard}
            className="sun-btn-ghost flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#b57e16]" />
            <span>Scores</span>
          </button>
        </nav>

        <div className="pointer-events-auto sun-surface-soft rounded-xl px-4 py-2 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <CoinIcon size={20} />
            <span className="font-mono-num text-base font-semibold text-[#332d26]">
              {save.coins}
            </span>
          </div>
          <span className="text-[#a59680]" aria-hidden="true">|</span>
          <div className="text-xs font-medium text-[#5c4938] whitespace-nowrap">
            Best <span className="font-mono-num font-semibold text-[#2e5e3f] ml-1">{save.highDistance}m</span>
          </div>
        </div>
      </div>

      {/* Upper-Center Title Lockup resting cleanly in sunlit sky space above the runner */}
      <div className="flex flex-col items-center mt-2 sm:mt-4 mb-auto">
        <SunwayTitleLockup className="w-[310px] sm:w-[440px] max-w-[90vw] drop-shadow-sm" />
        <p className="text-xs sm:text-sm font-medium text-[#332d26] mt-1 bg-[#f7f3ea]/80 px-3 py-1 rounded-md border border-[#8b7355]/20">
          Runner: <strong className="font-semibold">{activeChar.name}</strong>
          <span className="mx-2 text-[#8b7355]">·</span>
          Boards: <strong className="font-mono-num font-semibold">{save.boardCharges}</strong>
          {save.tutorialCompleted && (
            <>
              <span className="mx-2 text-[#8b7355]">·</span>
              <span className="text-[#2e5e3f] font-semibold">First Level Cleared</span>
            </>
          )}
        </p>
      </div>

      {/* Bottom Start Action Area & Clean Control Hint */}
      <div className="flex flex-col items-center gap-3 pb-1">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart('infinity');
            }}
            className="sun-btn-primary font-display text-2xl tracking-wide font-bold px-9 py-3 rounded-xl whitespace-nowrap cursor-pointer"
          >
            Play Infinity Way
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart('tutorial');
            }}
            className="sun-btn-secondary font-display text-xl tracking-wide font-bold px-7 py-3 rounded-xl whitespace-nowrap cursor-pointer"
          >
            First Level
          </button>
        </div>

        <p className="text-xs font-medium text-[#332d26] bg-[#f7f3ea]/80 px-3.5 py-1 rounded-md border border-[#8b7355]/20 text-center">
          {save.settings.controlMode === 'mobile'
            ? 'Mobile Controls · Swipe or Tap Buttons to Move, Jump & Slide · Double-Tap Board'
            : 'A / D or Arrows Move · Space / W Jump · S Slide · Double-Tap / E Skateboard · Esc Pause'}
        </p>
      </div>
    </div>
  );
}
