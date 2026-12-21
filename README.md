# TNTT Giáo Xứ Thuận Phát — Quản Lý Hồ Sơ Con Người 360° (Demo Prototype)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/import?s=https://github.com/Kelvin2704/tntt-thuan-phat)

Nền tảng quản lý Thiếu Nhi Thánh Thể & Giáo Lý viên theo hướng **mobile-first**, lấy **con người làm trung tâm (People 360°)**, giúp Ban Giáo Lý quản lý hồ sơ, phân ngành, tổ chức lớp học, nhập danh sách từ PDF/Template và tổng kết lên lớp cuối năm trực tiếp trên điện thoại.

---

## Tính năng chính (Giai đoạn 1 — People 360°)

- **Khởi đầu sạch (Clean Start) & Nút Dữ liệu mẫu 1 chạm:**
  - Khi mở lần đầu, ứng dụng hoàn toàn trống (**0 lớp · 0 thiếu nhi · 0 nhân sự**), không lưu sẵn dữ liệu thật nào.
  - Nhấn nút **`Dữ liệu mẫu`** trên thanh tiêu đề (hoặc màn hình chính) để nạp nhanh bộ dữ liệu mô phỏng **23 lớp (5 ngành TNTT, ~688 em) & 14 Cha · Sơ · Thầy · GLV** phục vụ buổi demo; có thể **`Xóa sạch dữ liệu`** bất cứ lúc nào.
- **Phân cấp 5 Ngành TNTT & Ban Giáo Lý:**
  - `Chiên Con` (Hồng), `Ấu Nhi` (Xanh lá), `Thiếu Nhi` (Xanh dương), `Nghĩa Sĩ` (Vàng), `Hiệp Sĩ` (Nâu), `Huynh Trưởng` (Đỏ), cùng nhóm `Cha xứ · Quý Thầy · Quý Sơ`.
  - Hỗ trợ giao diện Sáng / Tối, bo tròn mềm mại, thanh tab dạng tai đánh dấu (Folder Tabs) & Bottom Sheet thích ứng trên điện thoại.
- **Mã định danh bất biến (`User ID`) & Hồ sơ 360°:**
  - Mỗi thành viên có `User ID` riêng (`USR-CL-xxxx`, `USR-HT-xxxx`, `USR-TN-xxxx`) và mã QR cá nhân.
  - Quản lý đầy đủ thông tin cá nhân, hành trình Bí tích (Rửa Tội, Rước Lễ Lần Đầu, Thêm Sức), liên hệ phụ huynh (ẩn bớt số điện thoại để bảo mật), và lịch sử lớp học theo niên khóa.
- **Nhập danh sách PDF / CSV & Tải Template chuẩn:**
  - Hỗ trợ tải **Template chuẩn 19 cột (CSV UTF-8)** để các lớp nhập liệu đồng bộ.
  - Tự động đọc file **PDF danh sách lớp** ngay trên trình duyệt (client-side), tách cột Thông tin, Bí tích, Phụ huynh, Địa chỉ và gán/khớp `User ID` tự động.
- **Quản lý Lớp học & Tổng kết cuối năm:**
  - Tạo mới, chỉnh sửa, xóa lớp học, thêm nhanh thiếu nhi vào lớp hoặc xuất/chia sẻ danh sách lớp.
  - Ghi nhận trạng thái **Lên lớp / Ở lại** kèm lý do cho từng em hoặc hàng loạt cuối niên khóa.

---

## Triển khai lên Vercel (1 chạm)

1. Nhấn nút **Deploy with Vercel** ở đầu trang (hoặc truy cập: `https://vercel.com/new/import?s=https://github.com/Kelvin2704/tntt-thuan-phat`).
2. Đăng nhập bằng tài khoản GitHub của bạn và chọn **Deploy** (không cần cấu hình build — đây là static web app chạy trực tiếp từ `index.html`).
3. Mọi thay đổi sau này khi push lên nhánh `main` sẽ tự động cập nhật bản demo trên Vercel.

## Chạy thử cục bộ

Mở trực tiếp file `index.html` bằng trình duyệt hoặc chạy server tĩnh:

```bash
npx serve .
```
