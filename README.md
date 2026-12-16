# 🎄 Vòng Quay May Mắn Giáng Sinh (NOEL Lucky Wheel)

Website vòng quay may mắn chủ đề Giáng Sinh:
- Quét mã QR trực tiếp bằng điện thoại cùng mạng Wi-Fi để mở form đăng ký.
- Tự động cấp mã dự thưởng `NOELxxxxx` (chống trùng SĐT) và đồng bộ realtime.
- Giao diện vòng quay Quả cầu tuyết 3D chuyển động kèm nhạc Giáng Sinh & hiệu ứng pháo giấy.
- Điều chỉnh số lượng mã rút ra mỗi lượt quay, chỉ hiển thị **Mã + Họ và tên**.
- Kho dữ liệu realtime đầy đủ thông tin, hỗ trợ tìm kiếm và xóa trực tiếp.
- Hỗ trợ cơ cấu tỷ lệ trúng thưởng theo SĐT qua file `rigged-config.json` (chỉ trúng khi đã tham gia và chỉ trúng 1 lần duy nhất).

## 1. Cách chạy chương trình (Không cần cài phần mềm gì thêm)

Chỉ cần chép **toàn bộ thư mục này** sang máy tính Windows bất kỳ và **nháy đúp vào file `CHAY_VONG_QUAY.bat`**.
- Trình duyệt sẽ tự động mở màn hình vòng quay tại `http://localhost:3000`.
- Điện thoại dùng chung Wi-Fi quét mã QR trên màn hình sẽ mở thẳng trang đăng ký.
- *(Nếu Windows Firewall hiện bảng hỏi quyền truy cập mạng cho `node.exe`, hãy bấm **Allow / Cho phép** trên mạng Private).*

*(Dành cho máy đã cài Node.js muốn tự build lại code: `npm install`, `npm run build`, `npm start`).*

## 2. Cơ cấu tỷ lệ trúng thưởng (`rigged-config.json`)

Mở file `rigged-config.json` ngay tại thư mục gốc dự án để chỉnh sửa (có hiệu lực ngay ở lượt quay kế tiếp, không cần tắt server):

```json
{
  "enabled": true,
  "targets": [
    {
      "phone": "0901234567",
      "winRate": 80,
      "note": "Tỷ lệ 80% trúng ở mỗi lượt quay"
    },
    {
      "phone": "0987654321",
      "winRate": 100,
      "note": "Chắc chắn trúng 100% ở lượt quay kế tiếp"
    }
  ]
}
```

- `winRate`: từ `1` đến `100` (%).
- Điều kiện bắt buộc: SĐT đó **phải đã đăng ký tham gia** và **chưa trúng thưởng lần nào**.
- Mỗi người chơi **chỉ trúng 1 lần duy nhất**, sau khi trúng sẽ tự động bị loại khỏi danh sách quay.

## 3. Thay nhạc Giáng Sinh riêng (tuỳ chọn)

Web đã tích hợp sẵn nhạc Giáng Sinh chạy offline. Nếu muốn phát bài hát `.mp3` riêng của bạn, chỉ cần đặt file tại:
`public/music/christmas.mp3`
Web sẽ tự động nhận và phát bài đó khi bạn bấm nút **Nhạc Noel**.
