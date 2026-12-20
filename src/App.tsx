import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterModal } from './components/CharacterModal';
import { HudOverlay } from './components/HudOverlay';
import { MainMenu } from './components/MainMenu';
import { ScoreboardModal } from './components/ScoreboardModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StatusModal } from './components/StatusModal';
import { SoundEngine } from './game/audio';
import { SubwayEngine } from './game/SubwayEngine';
import {
  buyCharacter,
  buyOrEquipBoard,
  buyOrEquipShoes,
  createDefaultSave,
  loadSave,
  openChest,
  persistSave,
  recordRunResult,
  updateSettings,
  upgradeCharacter,
} from './game/storage';
import {
  CharacterId,
  ChestCategory,
  ChestOpenResult,
  GameMode,
  GameSettings,
  HudSnapshot,
  PlayerSave,
} from './game/types';

type OpenDialog = 'none' | 'characters' | 'shop' | 'settings' | 'scores';

function createInitialHud(save: PlayerSave): HudSnapshot {
  return {
    phase: 'title',
    mode: 'infinity',
    outcome: 'none',
    distance: 0,
    bestDistance: save.highDistance,
    isNewBest: false,
    coinsRun: 0,
    totalCoins: save.coins,
    baseHearts: 2,
    maxBaseHearts: 2,
    skateboardActive: false,
    skateboardRatio: 0,
    skateboardSec: 0,
    boardCharges: save.boardCharges,
    magnetActive: false,
    magnetRatio: 0,
    cityTheme: 'modern',
    speedKmh: 0,
    comboCount: 0,
    tutorialStep: 'lane_switch',
    tutorialProgress: 0,
    muted: save.settings.muted,
    selectedCharacter: save.selectedCharacter,
    damageBanner: '',
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SubwayEngine | null>(null);
  const skateBarRef = useRef<HTMLDivElement | null>(null);
  const magnetBarRef = useRef<HTMLDivElement | null>(null);
  const uiSoundRef = useRef<SoundEngine | null>(null);

  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const saveRef = useRef<PlayerSave>(save);
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(save));
  const [openDialog, setOpenDialog] = useState<OpenDialog>('none');
  const [lastChestReward, setLastChestReward] = useState<ChestOpenResult | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const applySave = useCallback((next: PlayerSave) => {
    saveRef.current = next;
    setSave(next);
    persistSave(next);
    engineRef.current?.updateSave(next);
    uiSoundRef.current?.setMuted(next.settings.muted);
    uiSoundRef.current?.setVolume(next.settings.sfxVolume);
  }, []);

  useEffect(() => {
    document.body.dataset.state = 'title';
    uiSoundRef.current = new SoundEngine();
    uiSoundRef.current.setMuted(saveRef.current.settings.muted);
    uiSoundRef.current.setVolume(saveRef.current.settings.sfxVolume);

    const mount = mountRef.current;
    if (!mount) return;

    try {
      const engine = new SubwayEngine(mount, saveRef.current, {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onRunFinished: ({ mode, outcome, distance, coinsRun, cityReached }) => {
          const { nextSave } = recordRunResult(saveRef.current, {
            id: `run_${Date.now()}`,
            mode,
            distance,
            coins: coinsRun,
            characterId: saveRef.current.selectedCharacter,
            cityReached,
            outcome,
            dateIso: new Date().toISOString(),
          });
          applySave(nextSave);
        },
        onBoardChargeUsed: () => {
          const cur = saveRef.current;
          applySave({ ...cur, boardCharges: Math.max(0, cur.boardCharges - 1) });
        },
        onBoardChargeFound: () => {
          const cur = saveRef.current;
          applySave({ ...cur, boardCharges: cur.boardCharges + 1 });
        },
      });
      engineRef.current = engine;
      engine.bindBarRefs(skateBarRef.current, magnetBarRef.current);

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        engine.startRun('infinity');
      }
    } catch {
      setWebglError('WebGL rendering is unavailable in this browser environment.');
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
      uiSoundRef.current?.dispose();
      uiSoundRef.current = null;
    };
  }, [applySave]);

  useEffect(() => {
    engineRef.current?.bindBarRefs(skateBarRef.current, magnetBarRef.current);
  }, [hud.phase, hud.magnetActive]);

  const handleStart = (mode: GameMode) => {
    setOpenDialog('none');
    engineRef.current?.startRun(mode);
  };

  const handleSelectCharacter = (id: CharacterId) => {
    applySave({ ...saveRef.current, selectedCharacter: id });
  };

  const handleBuyCharacter = (id: CharacterId) => {
    const next = buyCharacter(saveRef.current, id);
    if (next) {
      applySave(next);
      uiSoundRef.current?.playPowerup();
    }
  };

  const handleUpgradeCharacter = (id: CharacterId) => {
    const next = upgradeCharacter(saveRef.current, id);
    if (next) {
      applySave(next);
      uiSoundRef.current?.playPowerup();
    }
  };

  const handleOpenChest = (id: ChestCategory) => {
    const res = openChest(saveRef.current, id);
    if (res) {
      applySave(res.nextSave);
      setLastChestReward(res.result);
      uiSoundRef.current?.playChestOpen();
    }
  };

  const handleBuyOrEquipBoard = (boardId: string) => {
    const next = buyOrEquipBoard(saveRef.current, boardId);
    if (next) {
      applySave(next);
      uiSoundRef.current?.playCoin(2);
    }
  };

  const handleBuyOrEquipShoes = (shoesId: string) => {
    const next = buyOrEquipShoes(saveRef.current, shoesId);
    if (next) {
      applySave(next);
      uiSoundRef.current?.playCoin(2);
    }
  };

  const handleBuyBoardChargePack = () => {
    const cur = saveRef.current;
    if (cur.coins < 55) return;
    applySave({
      ...cur,
      coins: cur.coins - 55,
      boardCharges: cur.boardCharges + 3,
    });
    uiSoundRef.current?.playPowerup();
  };

  const handleChangeSettings = (patch: Partial<GameSettings>) => {
    applySave(updateSettings(saveRef.current, patch));
  };

  const handleToggleMute = () => {
    const cur = saveRef.current;
    applySave(updateSettings(cur, { muted: !cur.settings.muted }));
  };

  const handleResetProgress = () => {
    const fresh = createDefaultSave();
    applySave(fresh);
    setLastChestReward(null);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#82c8ee]">
      {/* Isolated WebGL canvas host */}
      <div
        ref={mountRef}
        data-testid="game-canvas"
        className="w-full h-full"
      />

      {webglError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-[#dff1f9]">
          <div className="sun-surface rounded-2xl p-6 max-w-md text-center">
            <h1 className="font-display text-3xl font-bold text-[#332d26]">Sunway Runner 3D</h1>
            <p className="text-sm text-[#5c4938] mt-2">{webglError}</p>
          </div>
        </div>
      )}

      {/* Title Screen Overlay */}
      {hud.phase === 'title' && (
        <MainMenu
          save={save}
          onStart={handleStart}
          onOpenCharacters={() => setOpenDialog('characters')}
          onOpenShop={() => {
            setLastChestReward(null);
            setOpenDialog('shop');
          }}
          onOpenSettings={() => setOpenDialog('settings')}
          onOpenScoreboard={() => setOpenDialog('scores')}
        />
      )}

      {/* Active Playing HUD */}
      {hud.phase === 'playing' && (
        <HudOverlay
          hud={hud}
          controlMode={save.settings.controlMode}
          skateBarRef={skateBarRef}
          magnetBarRef={magnetBarRef}
          onPause={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startRun(hud.mode)}
          onToggleMute={handleToggleMute}
          onAction={(action) => engineRef.current?.triggerAction(action)}
        />
      )}

      {/* Pause & Game Over / Tutorial Complete Modals */}
      {(hud.phase === 'paused' || hud.phase === 'gameover') && (
        <StatusModal
          hud={hud}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startRun(hud.mode)}
          onStartInfinity={() => engineRef.current?.startRun('infinity')}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Top-Left Quick Access Dialogs */}
      {openDialog === 'characters' && (
        <CharacterModal
          save={save}
          onClose={() => setOpenDialog('none')}
          onSelect={handleSelectCharacter}
          onBuy={handleBuyCharacter}
          onUpgrade={handleUpgradeCharacter}
        />
      )}

      {openDialog === 'shop' && (
        <ShopModal
          save={save}
          lastChestReward={lastChestReward}
          onDismissReward={() => setLastChestReward(null)}
          onClose={() => setOpenDialog('none')}
          onOpenChest={handleOpenChest}
          onUpgradeCharacter={handleUpgradeCharacter}
          onBuyOrEquipBoard={handleBuyOrEquipBoard}
          onBuyOrEquipShoes={handleBuyOrEquipShoes}
          onBuyBoardChargePack={handleBuyBoardChargePack}
        />
      )}

      {openDialog === 'settings' && (
        <SettingsModal
          save={save}
          onClose={() => setOpenDialog('none')}
          onChangeSettings={handleChangeSettings}
          onReplayTutorial={() => handleStart('tutorial')}
          onResetProgress={handleResetProgress}
        />
      )}

      {openDialog === 'scores' && (
        <ScoreboardModal save={save} onClose={() => setOpenDialog('none')} />
      )}
    </div>
  );
}
