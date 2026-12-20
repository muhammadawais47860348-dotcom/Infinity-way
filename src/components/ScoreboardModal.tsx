import { X } from 'lucide-react';
import { getCharacterDef } from '../game/catalog';
import { PlayerSave } from '../game/types';

interface ScoreboardModalProps {
  save: PlayerSave;
  onClose: () => void;
}

export function ScoreboardModal({ save, onClose }: ScoreboardModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#3d352d]/42">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scores-title"
        className="sun-surface rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#8b7355]/20">
          <div>
            <h2 id="scores-title" className="font-display text-3xl font-bold text-[#332d26]">
              Score Board
            </h2>
            <p className="text-xs text-[#6e5d48]">
              Distance records saved locally across sessions
            </p>
          </div>
          <button
            type="button"
            aria-label="Close score board"
            onClick={onClose}
            className="sun-btn-ghost w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto sun-scroll space-y-5">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="sun-surface-warm rounded-xl p-3.5">
              <div className="text-[11px] font-semibold text-[#6e5d48]">BEST DISTANCE</div>
              <div className="font-display text-3xl font-bold text-[#2e5e3f] tabular-nums">
                {save.highDistance}m
              </div>
            </div>
            <div className="sun-surface-warm rounded-xl p-3.5">
              <div className="text-[11px] font-semibold text-[#6e5d48]">TOTAL RUNS</div>
              <div className="font-display text-3xl font-bold text-[#332d26] tabular-nums">
                {save.totalRuns}
              </div>
            </div>
            <div className="sun-surface-warm rounded-xl p-3.5">
              <div className="text-[11px] font-semibold text-[#6e5d48]">TOTAL DISTANCE</div>
              <div className="font-display text-3xl font-bold text-[#2c6786] tabular-nums">
                {save.totalDistance}m
              </div>
            </div>
          </div>

          {save.runHistory.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#6e5d48] bg-[#f4efe4] rounded-xl border border-[#8b7355]/18">
              No runs recorded yet. Start First Level or Infinity Way to set your first distance mark!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#8b7355]/25 text-[11px] font-semibold text-[#6e5d48]">
                    <th className="py-2 pr-3">MODE</th>
                    <th className="py-2 pr-3">RUNNER</th>
                    <th className="py-2 pr-3">CITY</th>
                    <th className="py-2 pr-3 text-right">DISTANCE</th>
                    <th className="py-2 text-right">COINS</th>
                  </tr>
                </thead>
                <tbody>
                  {save.runHistory.map((r) => (
                    <tr key={r.id} className="border-b border-[#8b7355]/12">
                      <td className="py-2.5 pr-3 font-medium text-[#332d26]">
                        {r.mode === 'tutorial' ? 'First Level' : 'Infinity Way'}
                      </td>
                      <td className="py-2.5 pr-3 text-[#5c4938]">
                        {getCharacterDef(r.characterId).name}
                      </td>
                      <td className="py-2.5 pr-3 text-[#2c6786]">
                        {r.cityReached === 'future' ? 'Future City' : 'Modern City'}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono-num font-semibold text-[#2e5e3f]">
                        {r.distance}m
                      </td>
                      <td className="py-2.5 text-right font-mono-num text-[#9a6b14]">
                        {r.coins}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
