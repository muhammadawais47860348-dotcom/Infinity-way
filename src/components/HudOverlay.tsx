import { RefObject } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTutorialInstruction } from '../game/engineMath';
import { ControlMode, HudSnapshot } from '../game/types';
import { CoinIcon, HeartSocketIcon, MagnetIcon, SkateboardIcon } from './Icons';

interface HudOverlayProps {
  hud: HudSnapshot;
  controlMode: ControlMode;
  skateBarRef: RefObject<HTMLDivElement | null>;
  magnetBarRef: RefObject<HTMLDivElement | null>;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onAction: (action: 'left' | 'right' | 'jump' | 'slide' | 'skateboard') => void;
}

export function HudOverlay({
  hud,
  controlMode,
  skateBarRef,
  magnetBarRef,
  onPause,
  onRestart,
  onToggleMute,
  onAction,
}: HudOverlayProps) {
  const tutorialInfo =
    hud.mode === 'tutorial' ? getTutorialInstruction(hud.tutorialStep, controlMode) : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3.5 sm:p-5">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Distance & High Score + City Zone */}
        <div className="sun-surface-soft rounded-xl px-4 py-2.5 flex items-center gap-4">
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-[#6e5d48]">
              DISTANCE
            </div>
            <div className="font-display text-3xl leading-none font-bold text-[#332d26] tabular-nums">
              {hud.distance}
              <span className="text-lg ml-0.5 text-[#6e5d48]">m</span>
            </div>
          </div>
          <div className="h-8 w-px bg-[#8b7355]/25" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <div className="text-[11px] font-semibold text-[#5c4938] whitespace-nowrap">
              Best <span className="font-mono-num text-[#2e5e3f] font-semibold">{hud.bestDistance}m</span>
            </div>
            <div className="text-[11px] font-medium text-[#2c6786] whitespace-nowrap">
              {hud.cityTheme === 'future' ? 'Future City' : 'Modern City'}
              <span className="mx-1.5 text-[#9c8c78]">·</span>
              <span className="font-mono-num">{hud.speedKmh} km/h</span>
            </div>
          </div>
        </div>

        {/* Center Transient Event Banner */}
        {hud.damageBanner && (
          <div className="sun-surface-soft rounded-lg px-4 py-1.5 text-sm font-semibold text-[#332d26] whitespace-nowrap">
            {hud.damageBanner}
          </div>
        )}

        {/* Top-Right: Coins + Square Utility Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="sun-surface-soft rounded-xl px-3.5 py-2 flex items-center gap-2">
            <CoinIcon size={20} />
            <span className="font-mono-num text-lg font-bold text-[#332d26] leading-none">
              {hud.coinsRun}
            </span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="sun-btn-ghost w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-[#8c523b]" /> : <Volume2 className="w-4 h-4 text-[#332d26]" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart run"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="sun-btn-ghost w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#332d26]" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="sun-btn-ghost w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4 text-[#332d26]" />
          </button>
        </div>
      </div>

      {/* First Level Friendly Tutorial Banner (non-blocking, placed high in sky region) */}
      {tutorialInfo && hud.phase === 'playing' && (
        <div className="mx-auto mt-3 sun-surface rounded-xl px-5 py-2.5 max-w-md text-center">
          <div className="text-xs font-semibold text-[#2e5e3f] tracking-wide">
            First Level Guide · {tutorialInfo.title}
          </div>
          <div className="text-sm font-medium text-[#332d26] mt-0.5">
            {tutorialInfo.hint}
          </div>
        </div>
      )}

      {/* Bottom Perimeter: Vitality Hearts + Active Timers + Optional Mobile Touch Pad */}
      <div className="mt-auto flex flex-col gap-3">
        {controlMode === 'mobile' && (
          <div
            aria-label="Mobile touch controls"
            className="flex items-end justify-between gap-4 pointer-events-auto"
          >
            {/* Lane switch buttons on left thumb zone */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Move left"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.blur();
                  onAction('left');
                }}
                className="sun-btn-ghost w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer active:scale-95"
              >
                <ArrowLeft className="w-6 h-6 text-[#332d26]" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Move right"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.blur();
                  onAction('right');
                }}
                className="sun-btn-ghost w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer active:scale-95"
              >
                <ArrowRight className="w-6 h-6 text-[#332d26]" />
              </button>
            </div>

            {/* Jump / Slide buttons on right thumb zone */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Slide"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.blur();
                  onAction('slide');
                }}
                className="sun-btn-ghost w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer active:scale-95"
              >
                <ArrowDown className="w-6 h-6 text-[#332d26]" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.blur();
                  onAction('jump');
                }}
                className="sun-btn-secondary w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer active:scale-95"
              >
                <ArrowUp className="w-6 h-6 text-[#f7f3ea]" />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-end justify-between gap-4">
          <div className="sun-surface-soft rounded-xl px-4 py-2.5 flex flex-col gap-2 min-w-[196px]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1" aria-label={`Hearts: ${hud.baseHearts} of ${hud.maxBaseHearts}${hud.skateboardActive ? ' plus 1 skateboard heart' : ''}`}>
                {Array.from({ length: hud.maxBaseHearts }).map((_, idx) => (
                  <HeartSocketIcon
                    key={idx}
                    state={idx < hud.baseHearts ? 'full' : 'empty'}
                    size={23}
                  />
                ))}
                {hud.skateboardActive && (
                  <HeartSocketIcon state="shield" size={23} />
                )}
              </div>
              <span className="text-[11px] font-semibold text-[#5c4938]">
                {hud.skateboardActive ? '+1 Shield Heart' : `${hud.baseHearts} Hearts`}
              </span>
            </div>

            {/* Skateboard duration bar (DOM ref driven) */}
            <div className={`flex items-center gap-2 ${hud.skateboardActive ? 'opacity-100' : 'opacity-45'}`}>
              <SkateboardIcon size={18} />
              <div className="flex-1 h-2 bg-[#d9cfbe] rounded-full overflow-hidden">
                <div
                  ref={skateBarRef}
                  className="h-full bg-[#d99b26] origin-left"
                  style={{ transform: `scaleX(${hud.skateboardRatio})` }}
                />
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-[#5c4938] w-8 text-right">
                {hud.skateboardActive ? `${hud.skateboardSec.toFixed(1)}s` : `${hud.boardCharges}`}
              </span>
            </div>

            {/* Coin magnet bar (DOM ref driven, only shown when active) */}
            {hud.magnetActive && (
              <div className="flex items-center gap-2">
                <MagnetIcon size={18} />
                <div className="flex-1 h-2 bg-[#d9cfbe] rounded-full overflow-hidden">
                  <div
                    ref={magnetBarRef}
                    className="h-full bg-[#c85a3f] origin-left"
                    style={{ transform: `scaleX(${hud.magnetRatio})` }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-[#c85a3f]">Magnet</span>
              </div>
            )}
          </div>

          {/* Clickable Skateboard Double-Tap Trigger */}
          <button
            type="button"
            tabIndex={-1}
            disabled={hud.skateboardActive || (hud.mode !== 'tutorial' && hud.boardCharges <= 0)}
            onClick={(e) => {
              e.currentTarget.blur();
              onAction('skateboard');
            }}
            className={`pointer-events-auto rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm font-semibold cursor-pointer transition-transform active:scale-95 ${
              hud.skateboardActive
                ? 'bg-[#e8b42c] text-[#3b2e13] border border-[#9e7319]'
                : 'sun-btn-ghost disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
          >
            <SkateboardIcon size={20} />
            <span className="whitespace-nowrap">
              {hud.skateboardActive ? 'Riding' : 'Board (Double-Tap)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
