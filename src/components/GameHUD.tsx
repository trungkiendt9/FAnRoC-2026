import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  Gamepad2,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { InputState } from '../sim/physicsAndRules';
import { CameraPreset, HudSnapshot, MatchConfig } from '../types/fanroc';

interface GameHUDProps {
  config: MatchConfig;
  hud: HudSnapshot;
  cameraPreset: CameraPreset;
  muted: boolean;
  dockCollapsed: boolean;
  virtualInputRef: React.MutableRefObject<Partial<InputState>>;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onResetOrientation: () => void;
  onToggleDock: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  config,
  hud,
  cameraPreset,
  muted,
  dockCollapsed,
  virtualInputRef,
  onCycleCamera,
  onToggleMute,
  onTogglePause,
  onResetOrientation,
  onToggleDock,
}) => {
  const [showTouchPad, setShowTouchPad] = useState(false);

  const isScreening = config.examMode === 'screening_1v1';
  const showBanner = hud.lastBanner && performance.now() - hud.lastBanner.timestamp < 3600;
  const cameraLabel =
    cameraPreset === 'chase' ? 'Đuổi theo' : cameraPreset === 'sideline' ? 'Sân đấu' : 'FPV';

  const setVirtualKey = (key: keyof InputState, pressed: boolean) => {
    virtualInputRef.current[key] = pressed;
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Perimeter Scoreboard & Offside Alert */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-3 md:gap-5 bg-slate-950/90 border border-slate-700/80 rounded-2xl px-4 py-2 shadow-xl">
          {/* Red / Player Score */}
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-7 rounded-sm bg-red-500" />
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                {isScreening ? 'ĐIỂM CÁ NHÂN' : 'ĐỘI ĐỎ (BẠN)'}
              </div>
              <div className="text-2xl font-black text-white tabular-nums leading-none">
                {hud.redScore}
              </div>
            </div>
            {config.examMode === 'match_3v3_bo3' && (
              <div className="flex gap-1 ml-1">
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className={`w-2.5 h-2.5 rounded-sm border ${
                      i < hud.redSetWins
                        ? 'bg-red-400 border-red-300'
                        : 'bg-slate-800 border-slate-600'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Center Clock & Mode */}
          <div className="flex flex-col items-center px-3 border-x border-slate-800 min-w-[116px]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              {hud.phase === 'overtime'
                ? 'HIỆP PHỤ VÀNG'
                : hud.phase === 'penalty_shootout'
                  ? 'LUÂN LƯU 1v1'
                  : config.examMode === 'match_3v3_bo3'
                    ? `HIỆP ${hud.currentSet}/3`
                    : isScreening
                      ? `SÀNG LỌC • MỨC ${config.botDifficulty}`
                      : config.examMode === 'penalty_1v1'
                        ? 'PENALTY 15S'
                        : 'VÒNG BẢNG 3v3'}
            </span>
            <span
              className={`text-2xl font-black tabular-nums leading-tight ${
                hud.timeRemaining <= 15 ? 'text-amber-400' : 'text-white'
              }`}
            >
              {formatTime(hud.timeRemaining)}
            </span>
          </div>

          {/* Blue / Bot NPC Score */}
          <div className="flex items-center gap-2.5">
            {config.examMode === 'match_3v3_bo3' && (
              <div className="flex gap-1 mr-1">
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className={`w-2.5 h-2.5 rounded-sm border ${
                      i < hud.blueSetWins
                        ? 'bg-blue-400 border-blue-300'
                        : 'bg-slate-800 border-slate-600'
                    }`}
                  />
                ))}
              </div>
            )}
            <div className="text-left">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                {isScreening ? 'BOT NPC' : 'ĐỘI XANH'}
              </div>
              <div className="text-2xl font-black text-white tabular-nums leading-none">
                {hud.blueScore}
              </div>
            </div>
            <div className="w-3 h-7 rounded-sm bg-blue-500" />
          </div>
        </div>

        {/* Active Rule State Badges (Offside / Goal Block Warning / Warnings count) */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {hud.redOffside && (
            <div className="flex items-center gap-2 bg-amber-950/95 border border-amber-400 text-amber-200 px-3.5 py-1 rounded-lg text-xs font-bold shadow-lg">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              ĐỘI ĐỎ ĐANG VIỆT VỊ — Bay qua vạch giữa sân về sân nhà (bên Đỏ) để hóa giải!
            </div>
          )}

          {hud.playerGoalBlockTimer > 0.6 && (
            <div className="flex items-center gap-2 bg-rose-950/95 border border-rose-400 text-rose-100 px-3.5 py-1 rounded-lg text-xs font-bold shadow-lg tabular-nums">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              Cảnh báo đứng trong khung thành: {hud.playerGoalBlockTimer.toFixed(1)}s / 5.0s (Điều 23.3)
            </div>
          )}

          {(hud.redWarnings > 0 || hud.blueWarnings > 0) && (
            <div className="bg-slate-950/90 border border-slate-700 text-slate-300 px-3 py-1 rounded-lg text-[11px] font-semibold tabular-nums">
              Cảnh cáo: Đỏ {hud.redWarnings} • Xanh {hud.blueWarnings}
            </div>
          )}
        </div>

        {/* Transient Event Toast */}
        {showBanner && hud.lastBanner && (
          <div
            className={`mt-1 px-5 py-2 rounded-xl border text-center shadow-xl ${
              hud.lastBanner.tone === 'red'
                ? 'bg-red-950/92 border-red-400 text-red-50'
                : hud.lastBanner.tone === 'blue'
                  ? 'bg-blue-950/92 border-blue-400 text-blue-50'
                  : hud.lastBanner.tone === 'emerald'
                    ? 'bg-emerald-950/92 border-emerald-400 text-emerald-50'
                    : 'bg-amber-950/92 border-amber-400 text-amber-50'
            }`}
          >
            <div className="text-sm md:text-base font-black tracking-wide">
              {hud.lastBanner.text}
            </div>
            {hud.lastBanner.subtext && (
              <div className="text-xs opacity-90 mt-0.5">{hud.lastBanner.subtext}</div>
            )}
          </div>
        )}
      </div>

      {/* Center Countdown Overlay */}
      {hud.phase === 'countdown' && (
        <div className="flex flex-col items-center justify-center my-auto">
          <div className="bg-slate-950/88 border-2 border-amber-400 rounded-3xl px-10 py-6 text-center shadow-2xl">
            <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
              Hệ thống đếm ngược (Điều 21.3)
            </div>
            <div className="text-7xl font-black text-white tabular-nums mt-1">
              {hud.countdownValue}
            </div>
          </div>
        </div>
      )}

      {/* Optional On-Screen Virtual Controls (for touch/mouse testing) */}
      {showTouchPad && hud.phase !== 'countdown' && (
        <div className="pointer-events-auto flex items-end justify-between px-2 mb-2">
          <div className="grid grid-cols-3 gap-1.5 bg-slate-950/85 border border-slate-700 p-2 rounded-xl">
            <div />
            <button
              type="button"
              onPointerDown={() => setVirtualKey('up', true)}
              onPointerUp={() => setVirtualKey('up', false)}
              onPointerLeave={() => setVirtualKey('up', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              LÊN
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setVirtualKey('yawLeft', true)}
              onPointerUp={() => setVirtualKey('yawLeft', false)}
              onPointerLeave={() => setVirtualKey('yawLeft', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              ↺
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('down', true)}
              onPointerUp={() => setVirtualKey('down', false)}
              onPointerLeave={() => setVirtualKey('down', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              XUỐNG
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('yawRight', true)}
              onPointerUp={() => setVirtualKey('yawRight', false)}
              onPointerLeave={() => setVirtualKey('yawRight', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              ↻
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-slate-950/85 border border-slate-700 p-2 rounded-xl">
            <div />
            <button
              type="button"
              onPointerDown={() => setVirtualKey('forward', true)}
              onPointerUp={() => setVirtualKey('forward', false)}
              onPointerLeave={() => setVirtualKey('forward', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              ↑
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('boost', true)}
              onPointerUp={() => setVirtualKey('boost', false)}
              onPointerLeave={() => setVirtualKey('boost', false)}
              className="w-11 h-10 rounded-lg bg-amber-600 active:bg-amber-400 text-[10px] font-black text-slate-950"
            >
              TURBO
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('strafeLeft', true)}
              onPointerUp={() => setVirtualKey('strafeLeft', false)}
              onPointerLeave={() => setVirtualKey('strafeLeft', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              ←
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('backward', true)}
              onPointerUp={() => setVirtualKey('backward', false)}
              onPointerLeave={() => setVirtualKey('backward', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              ↓
            </button>
            <button
              type="button"
              onPointerDown={() => setVirtualKey('strafeRight', true)}
              onPointerUp={() => setVirtualKey('strafeRight', false)}
              onPointerLeave={() => setVirtualKey('strafeRight', false)}
              className="w-11 h-10 rounded-lg bg-slate-800 active:bg-sky-600 text-xs font-bold text-white"
            >
              →
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-slate-950/90 border border-b-0 border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Mở bảng điều khiển (H)
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Thu gọn (H)
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 md:gap-3 bg-slate-950/92 border border-slate-700/80 rounded-2xl px-4 py-2 shadow-2xl max-w-[95vw]">
            {/* Telemetry Mini Readout */}
            <div className="hidden sm:flex items-center gap-3 pr-3 border-r border-slate-800 text-xs tabular-nums">
              <div>
                <span className="text-slate-400">Tốc độ: </span>
                <strong className="text-sky-300">{hud.playerSpeed.toFixed(1)} m/s</strong>
              </div>
              <div>
                <span className="text-slate-400">Độ cao: </span>
                <strong className="text-emerald-300">{hud.playerAltitude.toFixed(1)} m</strong>
              </div>
              <div>
                <span className="text-slate-400">Chế độ: </span>
                <strong className="text-amber-300">
                  {config.flightMode === 'assisted' ? 'Hỗ trợ' : 'Tiêu chuẩn'}
                </strong>
              </div>
            </div>

            {/* Action Buttons */}
            <button
              type="button"
              onClick={onCycleCamera}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-sky-400" />
              Góc nhìn: {cameraLabel} (C)
            </button>

            <button
              type="button"
              onClick={onResetOrientation}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
              title="Hướng mũi drone về khung thành đối phương"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
              Canh hướng (R)
            </button>

            <button
              type="button"
              onClick={() => setShowTouchPad((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                showTouchPad || hud.gamepadConnected
                  ? 'bg-sky-900 text-sky-100 border border-sky-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 text-amber-400" />
              {hud.gamepadConnected ? 'Tay cầm USB' : 'Phím ảo'}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              Tạm dừng (Esc)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
