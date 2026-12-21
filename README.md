<p align="center">
  <img src="public/logo-tntt-thuan-phat.png" alt="Logo Đoàn TNTT Thuận Phát" width="110" />
</p>

# Đoàn TNTT Thuận Phát — Quản Lý Hồ Sơ Con Người 360°

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/import?s=https://github.com/Kelvin2704/tntt-thuan-phat)

Nền tảng quản lý Thiếu Nhi Thánh Thể & Giáo Lý viên (xây dựng bằng **React + TypeScript + Vite + Tailwind CSS + Phosphor Icons**) theo hướng **mobile-first**, lấy **con người làm trung tâm (People 360°)** dành cho **Đoàn TNTT Thuận Phát — Liên Đoàn Anrê Phú Yên, TGP Sài Gòn**.

---

## Công nghệ sử dụng

- **Frontend:** React 19, TypeScript 5 (strict mode), Vite 6
- **Styling & Icons:** Tailwind CSS v4, `@phosphor-icons/react`, Google Sans & Plus Jakarta Sans
- **Xử lý cục bộ:** Đọc file PDF (`DecompressionStream` + CMap) và CSV Template chuẩn 19 cột trực tiếp trên trình duyệt; tạo mã QR chuẩn ISO Version 2-L thuần TypeScript

## Tính năng chính (Giai đoạn 1 — People 360°)

- **Khởi đầu sạch (Clean Start) & Nút Dữ liệu mẫu 1 chạm:**
  - Mở lần đầu hoàn toàn trống (**0 lớp · 0 thiếu nhi · 0 nhân sự**), không chứa dữ liệu thật.
  - Bấm **`Dữ liệu mẫu`** trên thanh tiêu đề (hoặc màn hình chính) để nạp nhanh bộ dữ liệu mô phỏng **23 lớp (5 ngành TNTT, 684 em) & 14 Cha · Sơ · Thầy · GLV** phục vụ demo; có thể **`Xóa sạch dữ liệu`** bất kỳ lúc nào.
- **Nhận diện Xứ Đoàn TNTT Thuận Phát:** Logo tròn chính thức trong header, màn hình chào mừng & thông tin; đầy đủ `favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png` và `site.webmanifest`.
- **Phân cấp 5 Ngành TNTT & Ban Giáo Lý:** Chiên Con (Hồng), Ấu Nhi (Xanh lá), Thiếu Nhi (Xanh dương), Nghĩa Sĩ (Vàng), Hiệp Sĩ (Nâu), Huynh Trưởng (Đỏ), cùng nhóm Cha Xứ · Quý Sơ · Quý Thầy.
- **Mã định danh bất biến (`User ID`) & Hồ sơ 360°:** `USR-CL-xxxx`, `USR-HT-xxxx`, `USR-TN-xxxx`, thẻ QR cá nhân, hành trình Bí tích, thông tin phụ huynh (ẩn bớt SĐT) và lịch sử lớp học.
- **Nhập danh sách PDF / CSV & Xét lên lớp cuối năm:** Tải Template 19 cột chuẩn, tự đọc PDF bảng chữ, chỉnh sửa/xóa lớp học, và ghi nhận **Lên lớp / Ở lại** kèm lý do cho từng em hoặc cả lớp.

---

## Chạy cục bộ

```bash
npm install
npm run dev
```

## Build production

```bash
npm run build
npm run preview
```

## Triển khai lên Vercel (1 chạm)

Nhấn nút **Deploy with Vercel** ở đầu trang (Vercel tự nhận framework **Vite** và build từ `npm run build` → `dist`).
