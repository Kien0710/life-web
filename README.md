# Life Web

Web app chạy local để quản lý việc hằng ngày và tự học tiếng Anh (mức A2), dùng cho một người.
*A local-first personal app for daily tasks and English practice — Flask + SQLite backend, React + Vite + Tailwind frontend.*

Chi tiết yêu cầu: xem [SPEC.md](SPEC.md) · Giới thiệu dự án: [portfolio](https://kien0710.github.io/#/work/life-web).

![Màn hình Việc hôm nay](docs/screenshots/lifeweb-today.jpg)

## Tính năng

| Mục | Có gì |
|---|---|
| **Hôm nay** | Thêm, sửa, xóa việc; 4 mức ưu tiên, 5 danh mục; việc học tập bắt buộc có giờ hoặc hạn; việc lặp hằng ngày/tuần tự dời sang lần kế tiếp; nhắc việc Khẩn (trước 3 giờ) và Cao (trước 1 ngày) bằng thông báo trình duyệt |
| **Tiếng Anh** | Nhật ký mỗi ngày có góp ý lỗi cơ bản · Shadowing và phản xạ trả lời (đọc mẫu giọng Mỹ, ghi âm tại chỗ) · Chat với Gemini ở mức A2 · Thẻ từ vựng/ngữ pháp lật hai mặt, ôn theo lịch lặp lại 1-2-4-7-15-30-60 ngày, có phím tắt (cách: lật, 1: Quên, 2: Nhớ) |
| **Nhạc** | Upload và phát file m4a |
| **Tài liệu** | Link, file PDF/ảnh, ghi chú, tag, gắn với việc; đường tắt mở nhanh trang học |
| **Cài đặt** | Sáng/tối, xuất/nhập toàn bộ dữ liệu ra JSON |

## Ảnh chụp

| Ôn thẻ: lật xem đáp án, thanh tiến độ buổi ôn | Nhật ký tiếng Anh và góp ý lỗi |
|---|---|
| ![Ôn thẻ từ vựng](docs/screenshots/lifeweb-vocab.jpg) | ![Nhật ký tiếng Anh](docs/screenshots/lifeweb-diary.jpg) |

*Ảnh chụp dùng dữ liệu mẫu, không phải dữ liệu thật.*

## Công nghệ

- **Backend:** Python 3.10+, Flask, SQLite (một file `data.db`)
- **Frontend:** React 18, Vite 6, Tailwind CSS 4, Radix UI, lucide-react, Motion (hiệu ứng, tự tắt khi bật giảm chuyển động)
- **AI:** Google Gemini API (gói miễn phí), gọi bằng `urllib`, không cần SDK

## Cài đặt (một lần)

    pip install -r requirements.txt
    npm install
    cp .env.example .env      # rồi điền GEMINI_API_KEY nếu muốn dùng Chat AI

## Chạy

    npm run build
    python app.py

Mở http://127.0.0.1:5000

### Khi đang sửa giao diện

    python app.py          # terminal 1: API ở cổng 5000
    npm run dev            # terminal 2: giao diện ở cổng 5173, tự chuyển /api sang Flask

## Cấu trúc

    app.py            API Flask (việc, nhật ký, luyện nói, chat, nhạc, tài liệu, thẻ ôn, sao lưu)
    db.py             Tạo bảng SQLite và nâng cấp cột cho dữ liệu cũ
    decks.py          Bộ thẻ theo chủ đề lớp — thêm chủ đề mới ở đây
    src/app/          Giao diện React (components/, lib/api.ts, data/)

## Dữ liệu và quyền riêng tư

`data.db`, `music/`, `resources/`, `.env` và file sao lưu JSON **không** đưa lên Git.
Đồng bộ thư mục dự án bằng Google Drive/OneDrive nếu dùng nhiều máy, và không mở web trên hai máy cùng lúc.
