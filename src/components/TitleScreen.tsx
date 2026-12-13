import React, { useEffect } from 'react';
import { BookOpen, History, Play, Shield, Sparkles, Target, Trophy, Users } from 'lucide-react';
import {
  DIVISIONS,
  DivisionId,
  DroneRole,
  ExamMode,
  FlightMode,
  MatchConfig,
  SavedAttempt,
} from '../types/fanroc';

interface TitleScreenProps {
  config: MatchConfig;
  history: SavedAttempt[];
  onChangeConfig: (next: MatchConfig) => void;
  onStartMatch: () => void;
  onOpenRules: () => void;
  onOpenHistory: () => void;
}

const EXAM_MODES: Array<{
  id: ExamMode;
  title: string;
  subtitle: string;
  ruleRef: string;
  badge: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'screening_1v1',
    title: 'Sàng Lọc 1v1 Bot NPC',
    subtitle: '3 phút • Vị trí Striker • Ghi điểm cá nhân',
    ruleRef: 'Điều 17.1 & 20',
    badge: 'Vòng loại 1 (≥17 đội)',
    icon: <Target className="w-5 h-5 text-sky-400" />,
  },
  {
    id: 'match_3v3_single',
    title: 'Đối Kháng 3v3 (1 Hiệp)',
    subtitle: '3 phút • Đội Đỏ vs Đội Xanh • Vòng bảng',
    ruleRef: 'Điều 16 & 21',
    badge: 'Vòng bảng',
    icon: <Users className="w-5 h-5 text-rose-400" />,
  },
  {
    id: 'match_3v3_bo3',
    title: 'Đối Kháng 3v3 (BO3)',
    subtitle: 'Tối đa 3 hiệp • Hiệp phụ & Luân lưu 15s',
    ruleRef: 'Điều 17.3 & 24',
    badge: 'Loại trực tiếp',
    icon: <Trophy className="w-5 h-5 text-amber-400" />,
  },
  {
    id: 'penalty_1v1',
    title: 'Tập Penalty Luân Lưu',
    subtitle: '15 giây • Striker 1v1 Keeper đối phương',
    ruleRef: 'Điều 25',
    badge: 'Luyện phản xạ',
    icon: <Sparkles className="w-5 h-5 text-emerald-400" />,
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  config,
  history,
  onChangeConfig,
  onStartMatch,
  onOpenRules,
  onOpenHistory,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartMatch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartMatch]);

  const handleDivisionChange = (divId: DivisionId) => {
    const found = DIVISIONS.find((d) => d.id === divId);
    onChangeConfig({
      ...config,
      division: divId,
      flightMode: found ? found.defaultFlightMode : config.flightMode,
    });
  };

  const handleExamModeChange = (mode: ExamMode) => {
    onChangeConfig({
      ...config,
      examMode: mode,
      durationSeconds: mode === 'penalty_1v1' ? 15 : 180,
      playerRole: mode === 'screening_1v1' || mode === 'penalty_1v1' ? 'striker' : config.playerRole,
    });
  };

  const isTeamMode = config.examMode === 'match_3v3_single' || config.examMode === 'match_3v3_bo3';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-7 pointer-events-none">
      {/* Top Row: Bespoke SVG Title Lockup & Quick Action Buttons */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto bg-slate-950/90 border border-slate-700/80 rounded-2xl px-5 py-4 shadow-2xl max-w-xl">
          <div className="flex items-center gap-3.5">
            {/* Custom Inline SVG Drone Soccer Emblem */}
            <svg
              width="52"
              height="52"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
            >
              <circle cx="32" cy="32" r="28" stroke="#38BDF8" strokeWidth="3" strokeDasharray="6 3" />
              <circle cx="32" cy="32" r="21" stroke="#EF4444" strokeWidth="2.5" />
              <ellipse cx="32" cy="32" rx="28" ry="10" stroke="#94A3B8" strokeWidth="1.75" />
              <ellipse cx="32" cy="32" rx="10" ry="28" stroke="#94A3B8" strokeWidth="1.75" />
              <rect x="24" y="29" width="16" height="6" rx="2" fill="#FACC15" />
              <circle cx="20" cy="24" r="4" fill="#38BDF8" />
              <circle cx="44" cy="24" r="4" fill="#38BDF8" />
              <circle cx="20" cy="40" r="4" fill="#EF4444" />
              <circle cx="44" cy="40" r="4" fill="#EF4444" />
            </svg>
            <div>
              <div className="text-[11px] font-bold tracking-[0.2em] uppercase text-sky-400">
                FSchools Open STEM Day 2026–2027
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white leading-tight">
                FANROC 2026 <span className="text-amber-400">DRONE SOCCER</span>
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                Phòng thi &amp; Luyện tập Mô phỏng 3D chuẩn Luật thi đấu chính thức
              </p>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenRules}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors cursor-pointer shadow-lg"
          >
            <BookOpen className="w-4 h-4 text-sky-400" />
            Luật thi đấu &amp; Phím
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors cursor-pointer shadow-lg"
          >
            <History className="w-4 h-4 text-amber-400" />
            Lịch sử ({history.length})
          </button>
        </div>
      </div>

      {/* Bottom Configuration Deck (leaves center 3D arena clear to watch AI demo!) */}
      <div className="pointer-events-auto w-full max-w-6xl mx-auto bg-slate-950/92 border border-slate-700/80 rounded-2xl p-4 md:p-5 shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left 7 cols: Exam Modes */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Chọn Đề Thi / Thể Thức Mô Phỏng
              </span>
              <span className="text-xs text-slate-400">
                Theo Chương IV &amp; V — Luật FAnRoC 2026
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EXAM_MODES.map((m) => {
                const active = config.examMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleExamModeChange(m.id)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-950/75 border-sky-400 shadow-[0_0_0_1px_rgba(56,189,248,0.4)]'
                        : 'bg-slate-900/85 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-sm text-white">
                        {m.icon}
                        <span>{m.title}</span>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {m.ruleRef}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5">{m.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 cols: Division, Flight Mode, Pilot Info & Start CTA */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3 bg-slate-900/80 border border-slate-800 rounded-xl p-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Dòng thi (Điều 5)
                </label>
                <select
                  value={config.division}
                  onChange={(e) => handleDivisionChange(e.target.value as DivisionId)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-sky-400"
                >
                  {DIVISIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Chế độ bay (Điều 18)
                </label>
                <select
                  value={config.flightMode}
                  onChange={(e) =>
                    onChangeConfig({ ...config, flightMode: e.target.value as FlightMode })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-sky-400"
                >
                  <option value="assisted">Hỗ trợ (Tiểu học — Dễ lái)</option>
                  <option value="standard">Tiêu chuẩn (THCS/THPT)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Tên thí sinh / Đội (Điều 9)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={config.pilotName}
                  onChange={(e) => onChangeConfig({ ...config, pilotName: e.target.value })}
                  placeholder="VD: Minh An - Skyhacker"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              {isTeamMode ? (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Vị trí thi đấu (Điều 8)
                  </label>
                  <select
                    value={config.playerRole}
                    onChange={(e) =>
                      onChangeConfig({ ...config, playerRole: e.target.value as DroneRole })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-sky-400"
                  >
                    <option value="striker">Striker (Tiền đạo - Ghi bàn)</option>
                    <option value="sweeper">Sweeper (Trung vệ - Cản phá)</option>
                    <option value="keeper">Keeper (Thủ môn - Bảo vệ)</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Độ khó Bot NPC (Phụ lục 1)
                  </label>
                  <select
                    value={config.botDifficulty}
                    onChange={(e) =>
                      onChangeConfig({ ...config, botDifficulty: Number(e.target.value) })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-sky-400"
                  >
                    <option value={1}>Mức 1 (Làm quen)</option>
                    <option value={2}>Mức 2 (Cơ bản)</option>
                    <option value={3}>Mức 3 (Chuẩn thi đấu BTC)</option>
                    <option value={4}>Mức 4 (Nâng cao)</option>
                    <option value={5}>Mức 5 (Thử thách)</option>
                  </select>
                </div>
              )}
            </div>

            {isTeamMode && (
              <div className="flex items-center justify-between text-xs text-slate-300 bg-slate-950/70 rounded-lg px-3 py-1.5 border border-slate-800">
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  Độ khó AI đối thủ: <strong className="text-white">Mức {config.botDifficulty}</strong>
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, botDifficulty: lvl })}
                      className={`w-5 h-5 rounded text-[11px] font-bold cursor-pointer ${
                        config.botDifficulty === lvl
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onStartMatch}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-base tracking-wide shadow-lg cursor-pointer transition-transform active:scale-[0.99]"
            >
              <Play className="w-5 h-5 fill-current" />
              VÀO ĐẤU NGAY (ENTER)
            </button>
          </div>
        </div>

        {/* Single flat control-hint line */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            <strong className="text-slate-200">Điều khiển chuẩn Phụ lục 1:</strong>{' '}
            W/S Lên–Xuống · A/D Xoay · ↑↓←→ Tiến/Lùi/Trái/Phải · Space Tăng tốc · C Đổi góc camera · Hỗ trợ Tay cầm USB
          </span>
          <span className="text-sky-400 font-medium">
            Mục tiêu: Bay từ MẶT TRƯỚC → MẶT SAU vòng khung thành đối phương
          </span>
        </div>
      </div>
    </div>
  );
};
