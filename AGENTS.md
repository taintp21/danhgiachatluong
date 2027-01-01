# AGENTS.md — Hướng dẫn làm việc với dự án

Tài liệu này là chỉ dẫn bắt buộc cho AI coding agent (Codex, ChatGPT hoặc công cụ tương tự) khi làm việc trong repository này. Khi có yêu cầu mới của người dùng, ưu tiên yêu cầu mới nhất; không tự ý mở rộng phạm vi công việc.

## 1. Quy tắc Git bắt buộc

- Chỉ sử dụng nhánh `chatgpt` làm nhánh làm việc. Không tạo nhánh task/feature/fix riêng.
- Trước khi sửa: kiểm tra nhánh hiện tại, working tree, HEAD của `chatgpt` và `master`, các PR đang mở, cùng trạng thái CI liên quan. Nếu đang ở nhánh khác, không commit hoặc ghi thay đổi lên nhánh đó; chuyển về `chatgpt` an toàn sau khi kiểm tra thay đổi cục bộ.
- Không ghi đè, reset, checkout làm mất, hoặc xóa thay đổi chưa được xác nhận của người dùng.
- Hoàn thành task thì commit trên `chatgpt`, tạo PR từ `chatgpt` vào `master`.
- Theo dõi CI/checks đến khi kết thúc. Không dừng ở trạng thái PR đang chờ CI.
- Chỉ tự merge khi PR không có conflict/rủi ro, các kiểm tra bắt buộc đều đạt và GitHub cho phép merge. Nếu có conflict, lỗi kiểm tra, CI thất bại hoặc rủi ro chưa rõ, dừng lại và báo cụ thể; không cố merge.
- Sau khi merge, đồng bộ `chatgpt` với `master`, rồi xác minh hai nhánh trỏ cùng commit. Chỉ báo hoàn tất sau bước này.
- Không tạo PR trùng nếu đã có PR phù hợp. Kiểm tra PR hiện có trước khi tạo mới.
- Không tuyên bố đã chạy test/build, CI thành công, PR đã merge hoặc nhánh đã đồng bộ nếu chưa kiểm chứng thực tế.
- Báo cáo cuối ngắn gọn: thay đổi chính, kiểm tra đã chạy/kết quả, PR và trạng thái merge/đồng bộ.

## 2. Cách tiếp cận khi sửa code

- Trước tiên đọc các file liên quan, lần theo nơi gọi, import/export, kiểu dữ liệu, API, quyền truy cập và luồng dữ liệu liên quan. Không sửa theo phỏng đoán từ tên file hoặc một đoạn code rời rạc.
- Đọc `package.json` và cấu hình thực tế để xác định lệnh kiểm tra phù hợp; không tự giả định script tồn tại.
- Sửa đúng phạm vi yêu cầu. Không tự ý refactor diện rộng, đổi kiến trúc, thêm thư viện, tạo dữ liệu mẫu, thêm migration hoặc thay đổi hành vi ngoài yêu cầu.
- Sau khi sửa module, rà soát toàn bộ nơi sử dụng và dependency liên quan; chạy TypeScript/lint/test/build phù hợp trước khi tạo PR.
- Ưu tiên bản sửa nhỏ, dễ review, nhất quán với cấu trúc và quy ước hiện có.
- Không che lỗi bằng `any`, ép kiểu tùy tiện, catch rỗng hoặc fallback làm sai dữ liệu. Giữ thông báo lỗi đủ rõ để chẩn đoán.
- Không đưa secrets, mật khẩu, token, dữ liệu cá nhân hoặc thông tin môi trường nhạy cảm vào code, log, commit hay tài liệu.

## 3. Bối cảnh triển khai và dữ liệu

- Ứng dụng hướng tới triển khai nội bộ qua mạng LAN/intranet; không tạo phụ thuộc internet trong quá trình chạy ứng dụng.
- Không tự thêm dịch vụ cloud, telemetry, CDN, remote font/API hoặc bước cài đặt bắt buộc cần internet khi runtime.
- Dự án có frontend React/Vite và ứng dụng desktop Tauri; backend và SQLite cũng là thành phần của hệ thống. Xác minh cấu trúc hiện tại trước khi sửa.
- Tôn trọng yêu cầu lưu trữ dữ liệu cục bộ và phân quyền theo phạm vi. Không nới quyền chỉ để làm UI thuận tiện.
- Mọi thao tác có nguy cơ xóa dữ liệu, thay đổi schema, reset database, chạy migration phá hủy hoặc chuyển đổi dữ liệu phải được đánh giá kỹ; hỏi người dùng trước nếu có nguy cơ mất dữ liệu hoặc chưa được yêu cầu rõ ràng.
- Không tạo dữ liệu mẫu hoặc bản ghi giả trong database thật nếu người dùng không yêu cầu rõ.

## 4. Phân quyền và nghiệp vụ

- Quyền xem, sửa, chấm điểm và quản trị là các quyền khác nhau; luôn kiểm tra cả backend/API lẫn giao diện.
- Phạm vi tài khoản phải được áp dụng nhất quán ở truy vấn dữ liệu và thao tác ghi. Không để người dùng nhìn thấy hoặc sửa dữ liệu ngoài phạm vi được cấp.
- Với nghiệp vụ nhạy cảm như sửa kết quả đã lưu, phải giữ cơ chế yêu cầu lý do và lưu vết theo quy tắc hiện hành.
- Không tự thay đổi quy tắc tính điểm, ngưỡng xếp loại, trạng thái hoặc thuật ngữ nghiệp vụ nếu yêu cầu không đề cập.

## 5. Giao diện và tài nguyên hình ảnh

- Khi người dùng yêu cầu giữ nguyên giao diện/tài nguyên, phải dùng đúng asset, CSS, font, icon, kích thước, màu và bố cục đang có trong source. Không thay bằng hình AI, icon tự vẽ hoặc font/màu tương tự.
- Không tự ý chỉnh sửa logo, biểu trưng, huy hiệu, con dấu hoặc nhận diện đơn vị. Nếu cần ghép ảnh chụp giao diện, ưu tiên render giao diện thật bằng trình duyệt/WebView với asset và CSS thật.
- Không suy diễn nội dung chữ, màu sắc hay biểu tượng từ mô tả khi có thể đọc trực tiếp source hoặc asset.
- Giữ nhất quán trải nghiệm desktop/web và khả năng sử dụng trong môi trường triển khai đã nêu.

## 6. Kiểm tra trước khi bàn giao

Tùy phạm vi thay đổi, thực hiện các kiểm tra phù hợp, tối thiểu:

- Kiểm tra diff và xác nhận không có thay đổi ngoài phạm vi.
- Chạy typecheck/lint/test/build có liên quan theo script thực tế trong repository.
- Kiểm tra import/export, tham chiếu component/hàm, đường dẫn asset và kiểu dữ liệu.
- Với thay đổi quyền hoặc nghiệp vụ, kiểm tra cả trường hợp được phép và bị từ chối.
- Với thay đổi UI, xác minh trạng thái tải, rỗng, lỗi, kích thước màn hình và các chế độ giao diện có liên quan.
- Nêu rõ kiểm tra nào không thể chạy và lý do; không thay kết quả chưa chạy bằng giả định.

## 7. Giao tiếp và xử lý yêu cầu

- Trao đổi với người dùng bằng tiếng Việt, trực tiếp và ngắn gọn.
- Nếu yêu cầu đã rõ, bắt tay thực hiện; chỉ hỏi khi thiếu thông tin thiết yếu hoặc có nguy cơ ảnh hưởng dữ liệu/quyền.
- Không tự nhận đã hoàn thành phần việc chưa thực sự thực hiện.
- Khi có lỗi, nêu nguyên nhân đã xác minh, phạm vi ảnh hưởng và điểm đang bị chặn; không che giấu hoặc tiếp tục tạo thêm thay đổi rủi ro.
