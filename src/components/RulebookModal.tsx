import React from 'react';
import { X } from 'lucide-react';

interface RulebookModalProps {
  onClose: () => void;
}

export const RulebookModal: React.FC<RulebookModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div>
            <h2 className="text-lg font-black text-white">
              Tóm Tắt Luật Thi Đấu FAnRoC Drone Soccer Mô Phỏng 2026
            </h2>
            <p className="text-xs text-slate-400">
              Hướng dẫn trực quan cho phụ huynh &amp; thí sinh chuẩn bị thi đấu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-200 leading-relaxed">
          {/* Controls */}
          <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
            <h3 className="font-bold text-sky-400 mb-2">
              1. Bảng điều khiển chuẩn (Điều 11 &amp; Phụ lục 1)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                <div className="font-bold text-white mb-1">Tay trái — Cụm phím W A S D</div>
                <ul className="space-y-1 text-slate-300">
                  <li><strong className="text-amber-300">W / S</strong>: Bay lên cao / Hạ độ cao</li>
                  <li><strong className="text-amber-300">A / D</strong>: Xoay đầu drone sang trái / phải</li>
                </ul>
              </div>
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                <div className="font-bold text-white mb-1">Tay phải — Cụm phím Mũi tên (↑ ↓ ← →)</div>
                <ul className="space-y-1 text-slate-300">
                  <li><strong className="text-sky-300">↑ / ↓</strong>: Bay tiến về trước / lùi lại</li>
                  <li><strong className="text-sky-300">← / →</strong>: Nghiêng lướt sang trái / phải</li>
                  <li><strong className="text-emerald-300">Space</strong>: Tăng tốc nhanh · <strong className="text-emerald-300">R</strong>: Canh lại hướng</li>
                </ul>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              * Hỗ trợ tự động tay cầm chơi game / RC kết nối cổng USB. Dòng Tiểu học dùng{' '}
              <strong>Chế độ hỗ trợ</strong> (tự giữ độ cao); THCS/THPT dùng{' '}
              <strong>Chế độ tiêu chuẩn</strong>.
            </p>
          </section>

          {/* Goal & Offside */}
          <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
            <h3 className="font-bold text-emerald-400 mb-2">
              2. Bàn thắng hợp lệ &amp; Luật Việt vị (Điều 22 &amp; Hình 3)
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
              <li>
                <strong className="text-white">Chỉ Striker được ghi bàn (Điều 8.1):</strong> Drone
                Striker có vòng hào quang vàng trên đỉnh. Keeper và Sweeper bay qua khung thành không được tính điểm.
              </li>
              <li>
                <strong className="text-white">Đúng hướng Mặt trước → Mặt sau:</strong> Striker phải
                bay xuyên <strong>hoàn toàn</strong> qua vòng khung thành đối phương từ{' '}
                <strong>Mặt trước (phía giữa sân)</strong> ra <strong>Mặt sau</strong>. Bay từ mặt
                sau vào hoặc chưa qua hết vòng đã bật ra đều <strong>không hợp lệ</strong>.
              </li>
              <li>
                <strong className="text-white">Trạng thái Việt vị &amp; Hóa giải:</strong> Ngay sau
                khi ghi bàn, đội vừa ghi bàn chuyển sang trạng thái <strong>Việt vị</strong> (đèn đuôi
                chuyển vàng). Để ghi bàn tiếp, <strong>tất cả drone</strong> của đội đang ở sân đối
                phương phải bay qua <strong>vạch giữa sân</strong> về phần sân nhà.
              </li>
            </ul>
          </section>

          {/* Tournament Formats */}
          <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
            <h3 className="font-bold text-amber-400 mb-2">
              3. Thể thức các vòng thi &amp; Lỗi cần tránh (Điều 15, 17, 20, 23, 25)
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
              <li>
                <strong className="text-white">Dòng ≥ 17 đội — Vòng 1 Sàng lọc Bot NPC:</strong> Cả
                3 thí sinh thi riêng lẻ (3 phút/người, vị trí Striker, Bot Mức 3). Điểm đội = tổng bàn
                thắng của 3 bạn. Bàn thắng của Bot NPC <strong>không bị trừ điểm</strong>.
              </li>
              <li>
                <strong className="text-white">Trận đối kháng 3v3:</strong> 01 Striker + 01 Keeper + 01
                Sweeper. Vòng bảng đấu 1 hiệp 3 phút; Loại trực tiếp đấu BO3 (thắng 2 hiệp; hòa 3 hiệp
                đấu Hiệp phụ 1 phút Bàn thắng vàng → Luân lưu Penalty 1v1 15 giây/lượt).
              </li>
              <li>
                <strong className="text-white">Lỗi đứng chặn khung thành quá 5 giây (Điều 23.3):</strong>{' '}
                Drone đứng trong lòng vòng khung thành quá 5s bị tính 1 cảnh cáo. Tích lũy 02 cảnh cáo
                trong trận đối kháng = +1 bàn Penalty cho đối phương!
              </li>
            </ul>
          </section>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Đã hiểu, quay lại
          </button>
        </div>
      </div>
    </div>
  );
};
