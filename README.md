# Life Web

Web local quản lý việc hằng ngày và học tiếng Anh. Xem SPEC.md để biết chi tiết.

## Cài đặt (một lần)

    pip install -r requirements.txt
    npm install

## Chạy

Build giao diện rồi chạy máy chủ:

    npm run build
    python app.py

Mở http://127.0.0.1:5000

## Chạy khi đang phát triển giao diện

Mở hai terminal:

    python app.py          # terminal 1: API tại cổng 5000
    npm run dev            # terminal 2: giao diện tại cổng 5173, tự chuyển /api sang Flask
