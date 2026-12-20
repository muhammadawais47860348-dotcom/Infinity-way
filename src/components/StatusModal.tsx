import { HudSnapshot } from '../game/types';
import { CoinIcon } from './Icons';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onStartInfinity: () => void;
  onReturnTitle: () => void;
}

export function StatusModal({
  hud,
  onResume,
  onRestart,
  onStartInfinity,
  onReturnTitle,
}: StatusModalProps) {
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#3d352d]/40">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="sun-surface rounded-2xl p-6 w-full max-w-sm text-center"
        >
          <h2 id="pause-title" className="font-display text-3xl font-bold text-[#332d26]">
            Paused
          </h2>
          <p className="text-sm text-[#6e5d48] mt-1">
            {hud.mode === 'tutorial' ? 'First Level Guide' : 'Infinity Way'} · {hud.distance}m
          </p>

          <div className="flex flex-col gap-2.5 mt-5">
            <button
              type="button"
              onClick={onResume}
              className="sun-btn-primary py-2.5 px-5 rounded-xl font-semibold cursor-pointer"
            >
              Resume Run
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="sun-btn-ghost py-2.5 px-5 rounded-xl font-semibold cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-2 px-4 text-sm font-semibold text-[#5c4938] hover:text-[#332d26] cursor-pointer"
            >
              Return to Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'gameover') {
    const isTutorialDone = hud.outcome === 'tutorial_complete';
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#3d352d]/45">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gameover-title"
          className="sun-surface rounded-2xl p-6 sm:p-7 w-full max-w-md text-center"
        >
          <h2 id="gameover-title" className="font-display text-4xl font-bold text-[#332d26]">
            {isTutorialDone ? 'First Level Complete!' : 'Run Complete'}
          </h2>
          <p className="text-sm text-[#6e5d48] mt-1">
            {isTutorialDone
              ? 'You mastered lanes, jumps, slides, coins, and the skateboard shield.'
              : hud.isNewBest
                ? 'New personal high distance record!'
                : `Reached ${hud.cityTheme === 'future' ? 'Future City' : 'Modern City'}.`}
          </p>

          <div className="grid grid-cols-3 gap-2.5 mt-5">
            <div className="sun-surface-warm rounded-xl p-3">
              <div className="text-[11px] font-semibold text-[#6e5d48]">DISTANCE</div>
              <div className="font-display text-2xl font-bold text-[#332d26] tabular-nums mt-0.5">
                {hud.distance}m
              </div>
            </div>
            <div className="sun-surface-warm rounded-xl p-3">
              <div className="text-[11px] font-semibold text-[#6e5d48]">BEST</div>
              <div className="font-display text-2xl font-bold text-[#2e5e3f] tabular-nums mt-0.5">
                {hud.bestDistance}m
              </div>
            </div>
            <div className="sun-surface-warm rounded-xl p-3 flex flex-col items-center">
              <div className="text-[11px] font-semibold text-[#6e5d48]">COINS</div>
              <div className="font-display text-2xl font-bold text-[#9a6b14] tabular-nums mt-0.5 flex items-center gap-1">
                <CoinIcon size={16} />
                <span>{hud.coinsRun}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 mt-6">
            {isTutorialDone ? (
              <button
                type="button"
                data-start="true"
                onClick={onStartInfinity}
                className="sun-btn-primary py-3 px-6 rounded-xl font-display text-2xl font-bold tracking-wide cursor-pointer"
              >
                Start Infinity Way
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="sun-btn-primary py-3 px-6 rounded-xl font-display text-2xl font-bold tracking-wide cursor-pointer"
              >
                Try Again
              </button>
            )}
            <button
              type="button"
              onClick={onReturnTitle}
              className="sun-btn-ghost py-2.5 px-5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
