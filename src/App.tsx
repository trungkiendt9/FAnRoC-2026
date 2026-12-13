import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { DroneArenaCanvas } from './components/DroneArenaCanvas';
import { GameHUD } from './components/GameHUD';
import { MatchReportModal } from './components/MatchReportModal';
import { RulebookModal } from './components/RulebookModal';
import { TitleScreen } from './components/TitleScreen';
import { DroneSoccerSimulation, InputState } from './sim/physicsAndRules';
import {
  CameraPreset,
  DIVISIONS,
  DroneRole,
  HudSnapshot,
  MatchConfig,
  SavedAttempt,
} from './types/fanroc';

const STORAGE_KEY = 'fanroc_2026_attempts';

const DEFAULT_CONFIG: MatchConfig = {
  pilotName: 'Thí sinh #01 - Skyhacker',
  teamName: '01 - Skyhacker',
  division: 'tieuhoc_morong',
  flightMode: 'assisted',
  examMode: 'screening_1v1',
  playerRole: 'striker',
  botDifficulty: 3, // Phụ lục 1: dự kiến mức 3
  durationSeconds: 180,
};

function loadHistory(): SavedAttempt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [config, setConfig] = useState<MatchConfig>(DEFAULT_CONFIG);
  const [history, setHistory] = useState<SavedAttempt[]>(loadHistory);
  const [showRules, setShowRules] = useState(false);
  const [showHistoryOnly, setShowHistoryOnly] = useState(false);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('chase');

  const simRef = useRef<DroneSoccerSimulation | null>(null);
  if (!simRef.current) {
    simRef.current = new DroneSoccerSimulation(DEFAULT_CONFIG);
  }
  const activeSimRef = simRef as React.MutableRefObject<DroneSoccerSimulation>;

  const cameraPresetRef = useRef<CameraPreset>('chase');
  const virtualInputRef = useRef<Partial<InputState>>({});
  const savedFinishedRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(() => activeSimRef.current.getHudSnapshot());

  // Persist completed match attempt once per finished phase
  useEffect(() => {
    if (hud.phase === 'finished' && !savedFinishedRef.current) {
      savedFinishedRef.current = true;
      const divLabel =
        DIVISIONS.find((d) => d.id === config.division)?.label ?? config.division;
      const entry: SavedAttempt = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dateIso: new Date().toISOString(),
        pilotName: config.pilotName.trim() || 'Thí sinh',
        teamName: config.teamName,
        divisionLabel: divLabel,
        examMode: config.examMode,
        flightMode: config.flightMode,
        botDifficulty: config.botDifficulty,
        playerGoals: hud.validGoalsByPlayer,
        redScore: hud.redScore,
        blueScore: hud.blueScore,
        warnings: hud.redWarnings,
        resultText: hud.winReason,
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 20);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    } else if (hud.phase !== 'finished') {
      savedFinishedRef.current = false;
    }
  }, [hud.phase, hud.validGoalsByPlayer, hud.redScore, hud.blueScore, hud.redWarnings, hud.winReason, config]);

  const handleStartMatch = useCallback(() => {
    if (showRules || showHistoryOnly) return;
    savedFinishedRef.current = false;
    activeSimRef.current.startMatch(config);
    setHud(activeSimRef.current.getHudSnapshot());
  }, [config, activeSimRef, showRules, showHistoryOnly]);

  const handleTogglePause = useCallback(() => {
    const sim = activeSimRef.current;
    if (sim.phase === 'playing' || sim.phase === 'overtime' || sim.phase === 'penalty_shootout') {
      sim.pauseMatch();
      setHud(sim.getHudSnapshot());
    } else if (sim.phase === 'paused') {
      sim.resumeMatch();
      setHud(sim.getHudSnapshot());
    }
  }, [activeSimRef]);

  const handleResume = useCallback(() => {
    const sim = activeSimRef.current;
    if (sim.phase === 'paused') {
      sim.resumeMatch();
      setHud(sim.getHudSnapshot());
    }
  }, [activeSimRef]);

  const handleStartNextSet = useCallback(
    (newRole?: DroneRole) => {
      activeSimRef.current.spawnDronesForNextSet(newRole);
      if (newRole) {
        setConfig((c) => ({ ...c, playerRole: newRole }));
      }
      setHud(activeSimRef.current.getHudSnapshot());
    },
    [activeSimRef]
  );

  const handleBackToTitle = useCallback(() => {
    soundEngine.stopRotorHum();
    activeSimRef.current.setupTitleDemo();
    setHud(activeSimRef.current.getHudSnapshot());
  }, [activeSimRef]);

  const handleCycleCamera = useCallback(() => {
    setCameraPreset((prev) => {
      const order: CameraPreset[] = ['chase', 'sideline', 'fpv'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      cameraPresetRef.current = next;
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleDock = useCallback(() => {
    setDockCollapsed((prev) => !prev);
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans">
      {/* Persistent 3D WebGL Arena */}
      <DroneArenaCanvas
        simRef={activeSimRef}
        cameraPresetRef={cameraPresetRef}
        virtualInputRef={virtualInputRef}
        onHudUpdate={setHud}
        onTogglePause={handleTogglePause}
        onCycleCamera={handleCycleCamera}
        onToggleDock={handleToggleDock}
      />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleScreen
          config={config}
          history={history}
          onChangeConfig={setConfig}
          onStartMatch={handleStartMatch}
          onOpenRules={() => setShowRules(true)}
          onOpenHistory={() => setShowHistoryOnly(true)}
        />
      )}

      {/* Active Playing / Countdown / Paused HUD */}
      {hud.phase !== 'title' && (
        <GameHUD
          config={config}
          hud={hud}
          cameraPreset={cameraPreset}
          muted={muted}
          dockCollapsed={dockCollapsed}
          virtualInputRef={virtualInputRef}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onResetOrientation={() => activeSimRef.current.resetPlayerOrientation()}
          onToggleDock={handleToggleDock}
        />
      )}

      {/* Pause / Halftime / Finished / History Modal */}
      {(hud.phase === 'paused' ||
        hud.phase === 'halftime' ||
        hud.phase === 'finished' ||
        showHistoryOnly) && (
        <MatchReportModal
          config={config}
          hud={hud}
          history={history}
          showHistoryOnly={showHistoryOnly}
          onResume={handleResume}
          onStartNextSet={handleStartNextSet}
          onRestart={handleStartMatch}
          onBackToTitle={handleBackToTitle}
          onCloseHistoryOnly={() => setShowHistoryOnly(false)}
          onClearHistory={handleClearHistory}
        />
      )}

      {/* Official Rules & Controls Modal */}
      {showRules && <RulebookModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
