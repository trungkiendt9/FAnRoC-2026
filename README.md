# FAnRoC 2026 — Mô Phỏng Thi Đấu Drone Soccer 3D

Ứng dụng web mô phỏng 3D giúp học sinh và phụ huynh luyện tập, thi thử **Cuộc thi FAnRoC 2026 – Bảng Drone Soccer (Mô phỏng)** bám sát **Luật thi đấu chính thức**.

---

## Tính năng chính

- **4 chế độ thi đấu chuẩn Luật FAnRoC 2026:**
  1. **Vòng loại cơ sở 1 – Sàng lọc 1v1 Bot NPC (Điều 17.1 & 20):** Thi 03 phút ở vị trí Striker, Bot NPC mặc định Mức 3 (có tùy chọn Mức 1–5), bàn thắng của Bot không trừ điểm cá nhân.
  2. **Đối kháng 3v3 – Vòng bảng (Điều 16 & 21):** 01 hiệp 03 phút giữa Đội Đỏ và Đội Xanh (Striker, Keeper, Sweeper).
  3. **Đối kháng 3v3 – Loại trực tiếp BO3 (Điều 17.3 & 24):** Đấu tối đa 03 hiệp, nghỉ giữa hiệp cho phép đổi vị trí (Điều 8.3), hòa xét Hiệp phụ 01 phút Bàn thắng vàng và Luân lưu Penalty 1v1 (15 giây/lượt).
  4. **Tập luyện Penalty Luân lưu 1v1 (Điều 25):** Striker đối đầu trực tiếp Keeper trong 15 giây.
- **2 chế độ bay theo Dòng thi (Điều 18 & Phụ lục 1):**
  - **Tiểu học (Mở rộng / Nội bộ):** *Chế độ hỗ trợ* (giữ độ cao, tự cân bằng).
  - **THCS / THPT:** *Chế độ tiêu chuẩn* (vật lý quán tính đầy đủ).
- **Bắt luật thi đấu tự động (Chương V):**
  - Chỉ **Striker** mới được ghi bàn; phải bay **xuyên hoàn toàn qua vòng khung thành từ Mặt trước → Mặt sau** (Hình 3).
  - Tự động kích hoạt trạng thái **Việt vị** sau khi ghi bàn và kiểm tra **hóa giải việt vị** khi toàn đội bay qua vạch giữa sân về sân nhà (Điều 22).
  - Cảnh báo lỗi đứng chặn trong lòng vòng khung thành quá **05 giây** (Điều 23.3) và tính lỗi Penalty khi tích lũy 02 cảnh cáo (Điều 25.3).
- **Biên bản trận đấu & Lịch sử luyện tập:** Xuất **Biên bản trận đấu chuẩn Phụ lục 3** sau mỗi trận và tự động lưu lịch sử thi thử trên trình duyệt (`localStorage`).

---

## Bảng điều khiển (Phụ lục 1)

| Phím / Thiết bị | Chức năng |
| :--- | :--- |
| **`W` / `S`** | Bay lên cao / Hạ độ cao |
| **`A` / `D`** | Xoay đầu drone sang trái / phải |
| **`↑` / `↓`** | Bay tiến tới / Bay lùi |
| **`←` / `→`** | Nghiêng lướt sang trái / phải |
| **`Space`** | Tăng tốc nhanh (Turbo) |
| **`R`** | Canh lại hướng mũi drone về khung thành đối phương |
| **`C`** | Đổi góc nhìn Camera (*Đuổi theo* / *Sân đấu* / *FPV*) |
| **`H`** | Thu gọn / Mở thanh điều khiển dưới màn hình |
| **`Esc` / `P`** | Tạm dừng trận đấu |
| **Tay cầm USB / RC** | Tự động nhận diện khi cắm vào máy trước khi mở trình duyệt |

---

## Hướng dẫn tải về và chạy Local trên máy tính cá nhân

Trình mô phỏng chạy **100% trực tiếp trên máy tính cá nhân** (không cần API key, không cần kết nối mạng sau khi đã cài thư viện).

### Bước 1: Tải mã nguồn về máy
- **Cách 1 (Clone từ GitHub):**
  ```bash
  git clone <URL-repository-cua-ban>
  cd <ten-thu-muc-du-an>
  ```
- **Cách 2 (Tải file ZIP):**
  Nhấn **Code → Download ZIP** trên GitHub (hoặc tải từ Google AI Studio), sau đó giải nén ra một thư mục trên máy tính (ví dụ: `C:\fanroc-drone-soccer`).

### Bước 2: Cài đặt Node.js (chỉ cần làm 1 lần)
1. Truy cập [https://nodejs.org](https://nodejs.org) và tải phiên bản **LTS** (khuyên dùng) phù hợp với Windows hoặc macOS.
2. Cài đặt bình thường theo hướng dẫn trên màn hình.

### Bước 3: Cài thư viện và chạy trình mô phỏng
1. Mở **Terminal** (macOS/Linux) hoặc **Command Prompt / PowerShell** (Windows) tại thư mục dự án *(mẹo trên Windows: mở thư mục dự án trong File Explorer, gõ `cmd` vào thanh địa chỉ rồi nhấn Enter)*.
2. Chạy lệnh cài đặt thư viện (chỉ cần chạy lần đầu):
   ```bash
   npm install
   ```
3. Khởi động trình mô phỏng:
   ```bash
   npm run dev
   ```
4. Mở trình duyệt (**Chrome** hoặc **Edge**) và truy cập địa chỉ:
   ```text
   http://localhost:3000
   ```

> **Lưu ý:**
> - Những lần sau muốn mở lại để luyện tập, bạn chỉ cần mở thư mục dự án và chạy lại lệnh `npm run dev` (không cần chạy lại `npm install`).
> - Lịch sử thi thử được lưu cục bộ trong trình duyệt của máy tính đó.

---

## Lệnh build bản phát hành tĩnh (tùy chọn)

```bash
npm run build
npm run preview
```

Thư mục `dist/` sau khi build có thể triển khai lên bất kỳ dịch vụ static hosting nào (GitHub Pages, Vercel, Netlify, Cloudflare Pages).
