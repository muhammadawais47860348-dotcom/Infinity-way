import { X } from 'lucide-react';
import { GameSettings, PlayerSave } from '../game/types';

interface SettingsModalProps {
  save: PlayerSave;
  onClose: () => void;
  onChangeSettings: (patch: Partial<GameSettings>) => void;
  onReplayTutorial: () => void;
  onResetProgress: () => void;
}

export function SettingsModal({
  save,
  onClose,
  onChangeSettings,
  onReplayTutorial,
  onResetProgress,
}: SettingsModalProps) {
  const s = save.settings;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#3d352d]/42">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="sun-surface rounded-2xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#8b7355]/20">
          <h2 id="settings-title" className="font-display text-3xl font-bold text-[#332d26]">
            Settings
          </h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            className="sun-btn-ghost w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span id="controls-mode-label" className="text-sm font-semibold text-[#332d26]">
                Controls
              </span>
              <div
                role="group"
                aria-labelledby="controls-mode-label"
                className="flex items-center gap-1 p-1 rounded-lg bg-[#e5dccb] border border-[#8b7355]/20"
              >
                <button
                  type="button"
                  aria-pressed={s.controlMode === 'computer'}
                  onClick={() => onChangeSettings({ controlMode: 'computer' })}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    s.controlMode === 'computer'
                      ? 'bg-[#2e5e3f] text-[#f7f3ea]'
                      : 'text-[#5c4938] hover:text-[#332d26]'
                  }`}
                >
                  Computer
                </button>
                <button
                  type="button"
                  aria-pressed={s.controlMode === 'mobile'}
                  onClick={() => onChangeSettings({ controlMode: 'mobile' })}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    s.controlMode === 'mobile'
                      ? 'bg-[#2e5e3f] text-[#f7f3ea]'
                      : 'text-[#5c4938] hover:text-[#332d26]'
                  }`}
                >
                  Mobile
                </button>
              </div>
            </div>
            <p className="text-xs text-[#6e5d48] mt-1.5">
              {s.controlMode === 'mobile'
                ? 'Shows on-screen touch buttons alongside swipe and double-tap gestures.'
                : 'Uses keyboard controls (A/D or Arrows, Space/W, S, E/Shift, Esc).'}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <label htmlFor="toggle-mute" className="text-sm font-semibold text-[#332d26]">
              Sound Effects
            </label>
            <button
              id="toggle-mute"
              type="button"
              onClick={() => onChangeSettings({ muted: !s.muted })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                !s.muted ? 'bg-[#2e5e3f] text-[#f7f3ea]' : 'bg-[#d9cfbe] text-[#5c4938]'
              }`}
            >
              {s.muted ? 'Muted' : 'On'}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="sfx-vol" className="text-sm font-semibold text-[#332d26]">
                Effects Volume
              </label>
              <span className="font-mono-num text-xs font-semibold text-[#5c4938]">
                {Math.round(s.sfxVolume * 100)}%
              </span>
            </div>
            <input
              id="sfx-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.sfxVolume}
              onChange={(e) => onChangeSettings({ sfxVolume: Number(e.target.value) })}
              className="w-full accent-[#2e5e3f]"
            />
          </div>

          <div className="flex items-center justify-between">
            <label htmlFor="toggle-shake" className="text-sm font-semibold text-[#332d26]">
              Impact Camera Shake
            </label>
            <button
              id="toggle-shake"
              type="button"
              onClick={() => onChangeSettings({ cameraShake: !s.cameraShake })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                s.cameraShake ? 'bg-[#2e5e3f] text-[#f7f3ea]' : 'bg-[#d9cfbe] text-[#5c4938]'
              }`}
            >
              {s.cameraShake ? 'Enabled' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <label htmlFor="toggle-guides" className="text-sm font-semibold text-[#332d26]">
              Track Lane Guides
            </label>
            <button
              id="toggle-guides"
              type="button"
              onClick={() => onChangeSettings({ laneGuides: !s.laneGuides })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                s.laneGuides ? 'bg-[#2e5e3f] text-[#f7f3ea]' : 'bg-[#d9cfbe] text-[#5c4938]'
              }`}
            >
              {s.laneGuides ? 'Visible' : 'Hidden'}
            </button>
          </div>

          <div className="pt-3 border-t border-[#8b7355]/20 flex flex-col gap-2">
            <button
              type="button"
              onClick={onReplayTutorial}
              className="sun-btn-secondary py-2 px-4 rounded-lg text-sm font-semibold cursor-pointer"
            >
              Play First Level Tutorial
            </button>
            <button
              type="button"
              onClick={onResetProgress}
              className="py-2 px-4 rounded-lg text-xs font-semibold text-[#a6462e] hover:bg-[#c85a3f]/10 cursor-pointer"
            >
              Reset Saved Coins & High Scores
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
