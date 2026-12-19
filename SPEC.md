# SPEC: Web local quản lý cuộc sống và học tiếng Anh

Phiên bản: 1.3 (thêm quy tắc sắp xếp việc)
Chủ sở hữu: Lê Hồ Trung Kiên

## 1. Mục tiêu

Xây dựng một web app chạy local, dùng cho cá nhân, thay thế các ứng dụng lịch, nhắc việc, ghi chú và theo dõi thói quen. Tính năng chính là học tiếng Anh, tập trung vào **nói phản xạ** và **viết**. Từ vựng và ngữ pháp là phần bổ trợ, học theo lịch lặp lại.

## 2. Đối tượng sử dụng

Một người dùng duy nhất. Không có đăng nhập, không có tài khoản, không có tính năng mạng xã hội.

## 3. Phạm vi không làm (Out of scope)

- Không đăng nhập hoặc quản lý nhiều tài khoản.
- Không có tính năng mạng xã hội (chia sẻ, bình luận, theo dõi người khác).
- Không có push notification từ máy chủ. Thông báo chỉ là nhắc việc cục bộ khi web đang mở (xem mục 5.1).
- Không lưu hoặc cắt clip từ phim, không lưu video tải từ YouTube vào web (xem mục 11).

## 4. Bố cục, điều hướng và luồng dùng

### 4.1. Nguyên tắc giao diện

- **Một việc chính mỗi màn hình.** Mỗi trang chỉ có một khối nội dung chính. Phần phụ (thống kê, gợi ý) thu gọn hoặc đặt ở cuối trang.
- **Tối đa 5 mục trong sidebar.** Thêm mục mới phải bỏ hoặc gộp mục cũ.
- **Không hiển thị cùng lúc quá 3 hành động nổi bật** trên một màn hình. Các thao tác phụ đưa vào menu "…".
- **Không có điểm XP, cấp độ, huy hiệu hay bảng xếp hạng.** Web tập trung vào việc làm và việc học, không tạo áp lực game hóa.
- **Dùng chung một bộ màu và kiểu chữ** trên mọi màn hình, theo bộ design token đã chốt. Chế độ sáng và tối cùng dùng một bố cục.

### 4.2. Sidebar và các màn hình

Sidebar bên trái trên máy tính, chỉ hiện biểu tượng và tên ngắn. Trên điện thoại hoặc màn hình hẹp, sidebar thu thành thanh dưới cùng.

| Mục | Màn hình | Nội dung chính |
|---|---|---|
| Hôm nay | Việc hôm nay | Danh sách việc, thêm việc nhanh, nhắc việc |
| Tiếng Anh | Học tiếng Anh | Chọn một trong bốn phần: Nói và shadowing, Chat AI, Nhật ký, Từ vựng và ngữ pháp |
| Nhạc | Nghe nhạc | Danh sách file m4a, trình phát |
| Tài liệu | Tài liệu và đường tắt | Tài liệu tham khảo, đường tắt đến trang học |
| Cài đặt | Cài đặt | Mức tiếng Anh hiện tại, chế độ sáng/tối, thời gian nhắc việc, xuất/nhập JSON |

**Trang "Học tiếng Anh"** dùng thanh con ở đầu trang để chuyển giữa bốn phần, mỗi phần là một màn hình riêng, không hiển thị đồng thời.

**Trang "Hôm nay"** không hiển thị việc đã hoàn thành cho đến khi người dùng bấm "Hiện việc đã xong", để danh sách gọn.

### 4.3. Luồng dùng hằng ngày

1. Mở web, vào **Hôm nay**, xem việc cần làm.
2. Làm các việc học tập: bấm vào mục Tiếng Anh, chọn phần cần luyện.
3. Viết nhật ký cuối ngày ở phần Nhật ký.
4. Khi cần, mở Nhạc hoặc Tài liệu.

## 5. Chức năng chi tiết

### 5.1. Việc hôm nay (màn hình chính)

Mỗi việc có các trường:

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| Tên | Có | |
| Giờ làm | Không, nhưng với danh mục "học tập" thì phải có **hạn chót hoặc giờ làm** (một trong hai) | |
| Hạn chót | Như trên | |
| Mức độ ưu tiên | Không | 4 mức: **Khẩn, Cao, Vừa, Thấp** |
| Danh mục | Không | Gồm: **học tập, cá nhân, nội dung, sức khỏe, tài chính** |
| Lặp lại | Không | Có thể đặt lặp theo lịch (ví dụ hằng ngày, hằng tuần) |

Quy tắc bắt buộc: mọi việc thuộc danh mục **học tập** phải có hạn chót hoặc giờ làm.

**Sắp xếp:** theo mức ưu tiên (Khẩn → Cao → Vừa → Thấp), trong cùng mức thì việc có hạn chót gần hơn đứng trên. Việc không có hạn chót đứng sau cùng trong mức của nó. Việc đã xong không nằm trong danh sách chính.

**Nhắc việc:** chỉ áp dụng cho việc có mức **Khẩn** hoặc **Cao** và sắp đến hạn. Thời điểm nhắc: mức **Khẩn** nhắc trước **3 giờ**, mức **Cao** nhắc trước **1 ngày** so với hạn chót hoặc giờ làm.

### 5.2. Học tiếng Anh

**Mức độ hiện tại: Wall Street English level 6/20** (CEFR **A2**, nhóm Upper Waystage, cấp 6–9 của WSE). Đây là mức tự chọn cho nội dung của web:
- Câu nói, shadowing và nhật ký dùng từ vựng và cấu trúc câu A2: câu ngắn, thì hiện tại và quá khứ đơn, tình huống quen thuộc.
- Chat AI được đặt vai trò luyện giao tiếp ở mức A2: nói chậm, câu đơn giản, sửa lỗi nhẹ nhàng sau mỗi lượt.
- Khi tiến lên level 7 trở đi, người dùng tự đổi mức trong cài đặt để nội dung theo kịp.
- Web đóng vai trò bổ trợ cho lớp Wall Street English, không thay thế lớp học.

**a) Luyện nói và nghe phản xạ**
- Tổng hợp câu nói hằng ngày theo giọng Mỹ từ các nguồn đã chọn (xem mục 11).
- Nghe và shadowing: người dùng nghe câu mẫu, lặp lại theo.
- Mỗi câu lưu kèm nguồn (link) và ngày học.

**b) Chat với AI**
- Trò chuyện bằng chat để luyện giao tiếp.
- Dùng **Gemini** (gói miễn phí của Google).

**c) Nhật ký tiếng Anh hằng ngày**
- Mỗi ngày viết một bài nhật ký ngắn bằng tiếng Anh về những việc đã làm.
- Web xem và chỉnh sửa, góp ý lỗi sai.

**d) Từ vựng và ngữ pháp (bổ trợ)**
- Chia nhỏ thành các bài nhỏ.
- Ôn lại theo **lịch lặp lại** (spaced repetition): từ hoặc điểm ngữ pháp được nhắc lại sau các khoảng thời gian tăng dần.

### 5.3. Nghe nhạc

- Phát các bài hát nước ngoài mà người dùng yêu thích, để luyện nghe hiểu.
- Người dùng tự upload file nhạc định dạng **m4a** vào web. Web lưu file nhạc trong thư mục dự án để đồng bộ cùng dữ liệu.

### 5.4. Nội dung và tài liệu tham khảo

Mỗi tài liệu tham khảo có thể chứa:
- Đường link (kèm mốc thời gian nếu là video)
- File đính kèm (PDF, ảnh)
- Ghi chú tóm tắt
- Thẻ phân loại (tag)
- Liên kết với một việc cụ thể

### 5.5. Đường tắt (liên kết nhanh)

- Cho phép lưu các đường link hay dùng, ví dụ trang học của Wall Street English, nhấn một lần là mở trang đó trong tab mới.
- Mỗi đường tắt có: tên hiển thị, link, và tùy chọn gắn với một việc.
- Với việc thuộc danh mục "học tập" có gắn đường tắt, nút mở link hiện ngay trong việc đó, để bấm đúng giờ học là vào trang.
- Đường tắt chỉ là liên kết đến trang bên ngoài. Web không đăng nhập thay bạn và không lưu mật khẩu.
- Ví dụ mẫu: tên "Wall Street English – Dashboard", link `https://world.wallstreetenglish.com/learn/dashboard`, gắn với việc học tập hằng ngày.
- Trang này yêu cầu đăng nhập. Mở bằng tab mới trên trình duyệt: nếu trình duyệt đã nhớ phiên đăng nhập thì vào thẳng trang, nếu chưa thì đăng nhập một lần trên trình duyệt đó. Web không nhận và không lưu thông tin đăng nhập.

## 6. Dữ liệu cần lưu

- Việc hôm nay: tên, giờ làm, hạn chót, mức độ ưu tiên, danh mục, lịch lặp lại, trạng thái hoàn thành, đường tắt gắn kèm (nếu có).
- Đường tắt: tên hiển thị, link, việc được gắn (nếu có).
- Tài liệu tham khảo: đường link, file đính kèm, ghi chú, tag, liên kết với việc.
- Nhật ký tiếng Anh: nội dung bài viết, góp ý, ngày viết.
- Câu nói và từ vựng: nội dung, nguồn, lịch ôn.
- Lịch sử chat với AI (nếu cần xem lại).

Toàn bộ dữ liệu lưu trong **một file SQLite** trong thư mục dự án.

## 7. Lưu trữ và đóng gói

- Dữ liệu nằm trong một thư mục dự án, được đồng bộ bằng **Google Drive hoặc OneDrive** (gói miễn phí).
- Mã nguồn đẩy lên **GitHub repo công khai** (`Kien0710/life-web`, liên kết từ portfolio) để có lịch sử thay đổi và dễ khôi phục. Dữ liệu cá nhân (`data.db`, `music/`, `resources/`, `.env`, file sao lưu JSON) **không** đưa lên Git.
- Có chức năng **xuất/nhập JSON** làm bản sao lưu dự phòng.
- Đóng gói sao cho chạy được trên laptop khác: hướng dẫn cài đặt ngắn, không phụ thuộc máy cụ thể.
- Quy tắc sử dụng: không mở web trên hai máy cùng lúc, để tránh xung đột file dữ liệu.

## 8. Yêu cầu phi chức năng

- Chạy hoàn toàn local, không cần internet cho các chức năng cốt lõi (trừ chat AI và tổng hợp nội dung).
- Giao diện đơn giản, ưu tiên sử dụng nhanh hằng ngày.
- Chi phí: miễn phí. Chat AI dùng gói miễn phí của Gemini, có thể bị giới hạn số lượt.

## 9. Gợi ý kỹ thuật (chưa chốt)

- Backend: **Python Flask** cung cấp API (`/api/...`), dữ liệu lưu trong **SQLite**.
- Frontend: **React + Vite + Tailwind**, tái sử dụng bộ giao diện đã tạo trước đó (sidebar, theme sáng/tối, thẻ, thanh tiến độ). Dữ liệu mẫu được thay bằng gọi API của Flask.
- Khi build xong, Vite xuất ra thư mục `dist/` và Flask phục vụ thư mục này. Chạy một lệnh là mở được web.
- Các phần không thuộc SPEC (khóa học, XP, cấp độ, huy hiệu, đăng xuất, công tắc thông báo đẩy) sẽ được bỏ khi tái sử dụng.
- Chat AI: gọi Gemini API (gói miễn phí). Khóa API lưu trong file cấu hình cục bộ, **không** đưa lên Git hay thư mục đồng bộ công khai.

## 10. Quyết định đã chốt (thay cho câu hỏi mở)

- **Nội dung học đi theo chủ đề lớp Wall Street English.** Bài đầu tiên là **mô tả tính cách** (level 6, A2). Mỗi tuần một chủ đề, từ vựng và ngữ pháp của tuần đó được chia nhỏ và ôn theo lịch lặp lại.
- Nếu sau này cần thêm chủ đề, bạn chỉ cần thêm vào danh sách chủ đề, không sửa cấu trúc web.

## 11. Quyết định về nguồn học và bản quyền

Phần này do mình đề xuất thay bạn, bạn xem lại và cho biết nếu muốn đổi.

**Nguồn câu nói giọng Mỹ:**
- **VOA Learning English (Special English):** nội dung do chính phủ Mỹ sản xuất, nói chậm và rõ, giọng Mỹ, phù hợp để shadowing.
- **Tatoeba:** kho câu ví dụ có giấy phép mở (CC), có thể lấy câu kèm nguồn.
- **Từ điển có audio** (Cambridge, Merriam-Webster): nghe cách phát âm chuẩn Mỹ của từng từ.
- **Câu tự ghi lại:** các câu bạn tự nghĩ ra hoặc nghe được trong ngày, lưu kèm ngữ cảnh.

Trước khi đưa nội dung vào web, nên kiểm tra giấy phép của từng nguồn và chỉ lưu câu ngắn kèm link gốc.

**Video và clip phim:**
- Không lưu, không cắt clip từ phim, và không lưu video tải từ YouTube vào web.
- Chỉ lưu **link và mốc thời gian** (ví dụ 12:30–12:45) kèm ghi chú bằng lời của bạn. Bạn mở link khi cần xem.
- Bản ghi âm do chính bạn tạo, hoặc nội dung có giấy phép mở (ví dụ CC BY), thì được phép lưu trong web.

*Lưu ý: mình không phải luật sư. Quy định bản quyền khác nhau tùy quốc gia, nên nếu cần chắc chắn về một nội dung cụ thể, bạn nên hỏi chuyên gia pháp lý.*

## 12. Thứ tự triển khai (MVP trước, sau đó mở rộng)

Thứ tự được chọn để có giá trị dùng hằng ngày sớm nhất, và giảm rủi ro khi làm quá nhiều một lúc.

1. **Việc hôm nay:** thêm, sửa, đánh dấu hoàn thành, ràng buộc danh mục "học tập", mức ưu tiên, lặp lại theo lịch, nhắc việc Khẩn và Cao.
2. **Lưu trữ:** SQLite, xuất/nhập JSON, hướng dẫn chạy trên laptop khác, đồng bộ thư mục Drive/OneDrive, khởi tạo GitHub repo (công khai, không chứa dữ liệu cá nhân).
3. **Nhật ký tiếng Anh:** viết mỗi ngày, AI góp ý ở mức A2.
4. **Luyện nói và shadowing:** bài theo chủ đề lớp, bắt đầu từ "mô tả tính cách".
5. **Chat AI:** Gemini gói miễn phí, prompt đặt vai trò luyện giao tiếp A2.
6. **Nghe nhạc:** upload và phát file m4a.
7. **Tài liệu tham khảo:** link kèm mốc thời gian, file đính kèm, ghi chú, tag, liên kết với việc.
8. **Từ vựng và ngữ pháp:** lịch lặp lại (spaced repetition).

Điều kiện hoàn thành mỗi bước: dùng thật ít nhất 1 tuần trước khi làm bước tiếp theo, và ghi lại các điểm chưa tiện trong một file ghi chú riêng để cập nhật SPEC.
