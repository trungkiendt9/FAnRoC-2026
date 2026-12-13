import React, { useState } from 'react';
import { CheckCircle2, FileText, Play, RotateCcw, Trophy, X } from 'lucide-react';
import {
  DIVISIONS,
  DroneRole,
  HudSnapshot,
  MatchConfig,
  SavedAttempt,
} from '../types/fanroc';

interface MatchReportModalProps {
  config: MatchConfig;
  hud: HudSnapshot;
  history: SavedAttempt[];
  showHistoryOnly: boolean;
  onResume: () => void;
  onStartNextSet: (newRole?: DroneRole) => void;
  onRestart: () => void;
  onBackToTitle: () => void;
  onCloseHistoryOnly: () => void;
  onClearHistory: () => void;
}

export const MatchReportModal: React.FC<MatchReportModalProps> = ({
  config,
  hud,
  history,
  showHistoryOnly,
  onResume,
  onStartNextSet,
  onRestart,
  onBackToTitle,
  onCloseHistoryOnly,
  onClearHistory,
}) => {
  const [selectedRole, setSelectedRole] = useState<DroneRole>(config.playerRole);
  const [showOfficialMinutes, setShowOfficialMinutes] = useState(false);

  const divInfo = DIVISIONS.find((d) => d.id === config.division);
  const examLabel =
    config.examMode === 'screening_1v1'
      ? 'Vòng loại cơ sở 1 – Sàng lọc 1v1 Bot NPC'
      : config.examMode === 'match_3v3_single'
        ? 'Đối kháng 3v3 – Vòng bảng (1 hiệp)'
        : config.examMode === 'match_3v3_bo3'
          ? 'Đối kháng 3v3 – Loại trực tiếp (BO3)'
          : 'Tập luyện Penalty 1v1 (15 giây)';

  if (showHistoryOnly) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
        <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
            <h2 className="text-lg font-black text-white">Lịch Sử Thi Thử Của Thí Sinh</h2>
            <button
              type="button"
              onClick={onCloseHistoryOnly}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-5 overflow-y-auto space-y-2.5">
            {history.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">
                Chưa có lượt thi thử nào được lưu. Hãy bắt đầu 1 trận để ghi nhận thành tích!
              </p>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      {item.pilotName || 'Thí sinh'} ·{' '}
                      <span className="text-sky-400">{item.divisionLabel}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {new Date(item.dateIso).toLocaleString('vi-VN')} • {item.resultText}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-base font-black text-amber-400">
                      {item.redScore} – {item.blueScore}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Cá nhân: {item.playerGoals} bàn • Cảnh cáo: {item.warnings}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex justify-between">
            {history.length > 0 ? (
              <button
                type="button"
                onClick={onClearHistory}
                className="px-3.5 py-2 rounded-lg bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200 text-xs font-semibold cursor-pointer"
              >
                Xóa lịch sử
              </button>
            ) : (
              <div />
            )}
            <button
              type="button"
              onClick={onCloseHistoryOnly}
              className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pause Modal
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4">
        <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl text-center space-y-4">
          <h2 className="text-2xl font-black text-white">TẠM DỪNG TRẬN ĐẤU</h2>
          <p className="text-xs text-slate-400">
            Theo Điều 21.5: Mỗi đội được 01 lần tạm dừng kỹ thuật tối đa 60 giây.
          </p>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" /> Tiếp tục thi đấu (Esc)
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Thi lại từ đầu
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-sm cursor-pointer"
            >
              Đổi thể thức / Về màn hình chính
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Halftime between BO3 sets (allows changing role per Điều 8.3!)
  if (hud.phase === 'halftime') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/82 p-4">
        <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
          <div className="text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Nghỉ giữa hiệp (Điều 18 &amp; 8.3)
            </div>
            <h2 className="text-2xl font-black text-white mt-1">
              Tỷ số BO3: Đỏ {hud.redSetWins} – {hud.blueSetWins} Xanh
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Chuẩn bị bước vào Hiệp {hud.currentSet}. Bạn có thể đổi vị trí trước khi giám thị mở hiệp mới!
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5">
            <label className="block text-xs font-semibold text-slate-400 mb-2">
              Chọn vị trí cho Hiệp {hud.currentSet}:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['striker', 'sweeper', 'keeper'] as DroneRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRole(r)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border cursor-pointer ${
                    selectedRole === r
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {r === 'striker' ? 'Striker' : r === 'sweeper' ? 'Sweeper' : 'Keeper'}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartNextSet(selectedRole)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" /> Bắt đầu Hiệp {hud.currentSet}
          </button>
        </div>
      </div>
    );
  }

  // Finished Modal + Official Phụ lục 3 Match Minutes
  if (hud.phase === 'finished') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4">
        <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
          <div className="p-6 border-b border-slate-800 bg-slate-950/60 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold mb-2">
              <Trophy className="w-3.5 h-3.5" />
              KẾT THÚC LƯỢT THI MÔ PHỎNG
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white">
              {config.examMode === 'screening_1v1'
                ? `Điểm đội (Cá nhân): ${hud.redScore} Bàn`
                : hud.winner === 'red'
                  ? 'ĐỘI ĐỎ (BẠN) CHIẾN THẮNG!'
                  : hud.winner === 'blue'
                    ? 'ĐỘI XANH CHIẾN THẮNG!'
                    : 'TRẬN ĐẤU HÒA!'}
            </h2>
            <p className="text-sm text-slate-300 mt-1">{hud.winReason}</p>
          </div>

          <div className="p-6 overflow-y-auto space-y-4">
            {/* Quick Stat Cards */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Bàn hợp lệ của bạn</div>
                <div className="text-2xl font-black text-emerald-400 tabular-nums">
                  {hud.validGoalsByPlayer}
                </div>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Bàn không hợp lệ</div>
                <div className="text-2xl font-black text-amber-400 tabular-nums">
                  {hud.invalidAttemptsByPlayer}
                </div>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Cảnh cáo lỗi (Đỏ)</div>
                <div className="text-2xl font-black text-rose-400 tabular-nums">
                  {hud.redWarnings}
                </div>
              </div>
            </div>

            {/* Toggle Phụ Lục 3 Official Match Report */}
            <button
              type="button"
              onClick={() => setShowOfficialMinutes((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                {showOfficialMinutes
                  ? 'Ẩn Biên Bản Trận Đấu (Phụ lục 3)'
                  : 'Xem Biên Bản Trận Đấu Chuẩn BTC (Phụ lục 3)'}
              </span>
              <span>{showOfficialMinutes ? '▴' : '▾'}</span>
            </button>

            {showOfficialMinutes && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-800">
                      <td className="p-2.5 font-semibold text-slate-400 w-44">Dòng thi / Vòng thi</td>
                      <td className="p-2.5 text-white">
                        {divInfo?.label} — {examLabel}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-800">
                      <td className="p-2.5 font-semibold text-slate-400">Đội thi / Thí sinh</td>
                      <td className="p-2.5 text-white">
                        {config.pilotName || 'Thí sinh tập luyện'} (Chế độ:{' '}
                        {config.flightMode === 'assisted' ? 'Hỗ trợ' : 'Tiêu chuẩn'})
                      </td>
                    </tr>
                    <tr className="border-b border-slate-800">
                      <td className="p-2.5 font-semibold text-slate-400">Tỷ số / Điểm</td>
                      <td className="p-2.5 text-white tabular-nums">
                        {hud.setHistory.length > 0
                          ? hud.setHistory.map((s) => `Hiệp ${s.set}: ${s.red}–${s.blue}`).join(' | ')
                          : `Đỏ ${hud.redScore} – ${hud.blueScore} Xanh`}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-800">
                      <td className="p-2.5 font-semibold text-slate-400">Cảnh cáo, lỗi vi phạm</td>
                      <td className="p-2.5 text-white">
                        Đỏ: {hud.redWarnings} cảnh cáo • Xanh: {hud.blueWarnings} cảnh cáo
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold text-slate-400">Kết quả chung cuộc</td>
                      <td className="p-2.5 font-bold text-emerald-400">{hud.winReason}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Recent Match Logs */}
            {hud.recentLogs.length > 0 && (
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 max-h-36 overflow-y-auto space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-slate-400">
                  Nhật ký trọng tài trận đấu
                </div>
                {hud.recentLogs.map((log) => (
                  <div key={log.id} className="text-xs flex items-start gap-2 text-slate-300">
                    <span className="text-slate-500 tabular-nums shrink-0">[{log.timeStr}]</span>
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onBackToTitle}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
            >
              Đổi chế độ thi
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Chơi lại lượt mới
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
