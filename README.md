# Babiboo 🤰 – Cẩm nang thai kỳ

Trang web tĩnh (HTML/CSS/JS thuần, không cần build) dành cho bà bầu:

- **Bà bầu ăn gì?** – tra cứu gần 1.600 thực phẩm, món ăn ba miền và quốc tế, rau rừng, đồ uống, thảo dược, thuốc, chia 4 mức:
  - ✅ **Ăn được** · ⚠️ **Ăn ít** · 🚫 **Không nên ăn** · ⛔ **Tuyệt đối không**
  - Thanh tìm kiếm gõ có dấu hoặc không dấu (`rau ngot`, `ca phe`…), lọc theo mức độ và nhóm thực phẩm.
- **Dinh dưỡng** – theo 3 giai đoạn thai kỳ:
  - Nhu cầu năng lượng, đạm, nước; gợi ý riêng theo BMI.
  - Thực đơn mẫu 7 ngày × 6 bữa cho mỗi giai đoạn; điều chỉnh khi nghén, tiểu đường thai kỳ, thiếu máu, táo bón, phù/huyết áp cao, ăn chay.
  - Vi chất & thực phẩm chức năng cần bổ sung (axit folic, sắt, i-ốt, canxi, DHA, vitamin D…) với liều, cách uống; bảng bổ sung theo từng giai đoạn; danh sách không nên tự dùng.
- **Tổng quan** – tuổi thai hôm nay, ngày dự sinh, tiến độ thai kỳ, kích thước và sự phát triển của bé theo từng tuần (4–40); nhắc khi sắp đến ngày tái khám; **Hôm nay uống gì** (tick thuốc theo đơn còn hạn và vi chất đang uống); **Hôm nay ăn gì**.
- **Lịch khám** – chu kỳ khám định kỳ và 11 mốc khám/xét nghiệm quan trọng (độ mờ da gáy, hình thái học, tiểu đường thai kỳ, GBS…) tính theo ngày cụ thể; đánh dấu mốc đã khám; **📅 đặt/sửa ngày hẹn thật** (ngày, giờ, nơi khám, ghi chú) cho từng mốc — nhắc theo ngày hẹn thay cho khung khuyến nghị; **tự thêm mốc riêng** (xét nghiệm, tiêm phòng, siêu âm… bác sĩ hẹn vào ngày cụ thể) với giờ, nơi khám, ghi chú — xếp xen vào lịch, hiện ở trang chủ và nhắc trước; **thêm các mốc vào Lịch điện thoại** (file .ics có báo trước).
- **Sổ khám** – ghi từng lần khám (cân nặng mẹ, huyết áp, tim thai, cân nặng ước tính của bé, kết quả, thuốc được kê, lời dặn, ngày + giờ hẹn tái khám, ảnh giấy khám lưu trên máy), biểu đồ tăng cân so với khuyến nghị theo BMI và biểu đồ cân nặng bé; xuất/nhập file JSON để sao lưu (không gồm ảnh). Gợi ý ngày hẹn theo chu kỳ khám; lưu xong có thể thêm lịch hẹn vào Lịch điện thoại để được nhắc trước 1 ngày.
  - **📷 Tự điền từ ảnh**: chọn/chụp ảnh phiếu khám, kết quả siêu âm, đơn thuốc → đọc chữ tiếng Việt ngay trên trình duyệt (Tesseract.js) và tự điền các ô. Ảnh được làm phẳng sáng/tối, tăng nét, tự xoay thẳng; chữ sai dấu được sửa theo từ điển y khoa. Đơn thuốc được tách thành bảng: tên thuốc, hoạt chất, liều Sáng/Trưa/Chiều/Tối, cách dùng, số ngày, tổng số lượng (sửa được từng ô). Cũng có thể dán văn bản.
- **Nút sáng/tối** ở góc trên, ghi nhớ lựa chọn.
- Thông tin mẹ cố định: **Bùi Mỹ Hạnh**, sinh 10/10/1999 (sửa trong `MOM` ở `js/app.js`).

Dữ liệu cá nhân chỉ lưu trong `localStorage` của trình duyệt, không gửi đi đâu.

**Cập nhật phiên bản:** mỗi lần sửa code, đổi số phiên bản ở 3 chỗ cho khớp nhau: thẻ `<meta name="app-version">` và các đuôi `?v=` trong `index.html`, cùng file `version.json`. App (kể cả bản thêm vào màn hình chính iPhone) tự kiểm tra `version.json` mỗi khi mở lại và tự tải bản mới.

Trên iPhone, bản thêm vào màn hình chính và bản mở trong Safari lưu dữ liệu riêng; dùng **Xuất file / Nhập file** ở tab Sổ khám để chuyển qua lại.

## Chạy thử trên máy

Mở thẳng `index.html`, hoặc chạy một server tĩnh bất kỳ:

```bash
python3 -m http.server 8000
```

## Cấu trúc

| File | Nội dung |
| --- | --- |
| `index.html` | Khung trang, hộp thoại nhập liệu |
| `css/style.css` | Giao diện (sáng/tối, mobile trước) |
| `js/foods.js` | Dữ liệu thực phẩm – thêm/sửa món tại đây |
| `js/foods-more.js` | Thực phẩm bổ sung (món Việt, cá, rau, đồ uống, thuốc thường gặp…) |
| `js/foods-world.js` | Bổ sung lớn: rau rừng/vùng miền, trái cây thế giới, phô mai, món ba miền, món quốc tế, thuốc & thảo dược |
| `js/pregnancy.js` | Dữ liệu từng tuần thai, mốc khám, khuyến nghị tăng cân |
| `js/nutrition.js` | Nhu cầu dinh dưỡng, thực đơn mẫu, vi chất theo giai đoạn |
| `js/scan.js` | Đọc chữ từ ảnh (xử lý ảnh, sửa dấu), phân tích thành các trường lần khám và bảng đơn thuốc |
| `js/app.js` | Logic ứng dụng |

Thêm một thực phẩm: thêm một dòng vào `window.FOODS` trong `js/foods.js`:

```js
["Tên món", "tên gọi khác, tiếng Anh", "nhom", "ok|limit|avoid|never", "Lý do", "Lời khuyên"],
```

## Triển khai

Trang được phục vụ bằng **GitHub Pages** từ nhánh `main` (thư mục gốc).

> ⚠️ Thông tin chỉ mang tính tham khảo, tổng hợp từ khuyến cáo của WHO, NHS, FDA/EPA, ACOG và Bộ Y tế. Không thay thế tư vấn của bác sĩ.
