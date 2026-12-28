# Graphify cho dự án

Graphify tạo knowledge graph từ mã nguồn để tra cứu quan hệ giữa module, symbol, lời gọi hàm và luồng phụ thuộc. Công cụ phân tích AST của code cục bộ; không thêm dependency vào ứng dụng React/Vite/Express/SQLite/Tauri và không tham gia runtime hoặc gói cài đặt LAN.

## Cài đặt trên máy phát triển Windows

Yêu cầu Python 3.11.5–3.14 và `uv`. Nếu máy chưa có `uv`, cài bằng:

```powershell
winget install astral-sh.uv
```

Mở PowerShell mới tại thư mục gốc repository:

```powershell
uv tool install graphifyy
graphify install --project --platform agents
```

Lệnh thứ hai cài skill vào `.agents/skills/graphify/` trong repository để các coding agent tương thích Agent Skills có thể dùng. Skill upstream và các reference đi kèm đã được lưu trong repository này.

## Tạo và cập nhật bản đồ

Tạo knowledge graph lần đầu:

```powershell
graphify .
```

Sau khi code thay đổi:

```powershell
graphify . --update
```

Các kết quả nằm trong `graphify-out/`:
- `graph.html`: sơ đồ tương tác để xem các cụm và liên kết.
- `GRAPH_REPORT.md`: báo cáo kiến trúc, các node kết nối nhiều và liên kết đáng chú ý.
- `graph.json`: dữ liệu graph dùng để truy vấn.

Thư mục kết quả được bỏ qua bởi Git để tránh commit file sinh tự động và tránh làm PR phình to. Có thể mở `graphify-out/graph.html` trên máy phát triển; không cần đưa vào bản build hoặc triển khai nội bộ.

## Cách dùng trong quá trình phát triển

Ưu tiên Graphify khi cần hiểu luồng từ trang React qua API Express tới SQLite; sửa module dùng chung; thay đổi schema/logic có nhiều caller; rà soát ảnh hưởng trước khi refactor/tách module; hoặc tìm quan hệ giữa một hàm, nơi gọi nó và các test liên quan.

Với truy vấn chính xác, dùng `graphify def`, `graphify callers`, `graphify callees`, `graphify chain`, `graphify importers`, `graphify tests` hoặc `graphify outline`. Với câu hỏi kiến trúc rộng, dùng `graphify query "..." `.

## Quy tắc an toàn cho repository này

1. Graphify là công cụ hỗ trợ điều hướng, không phải bằng chứng đầy đủ về hành vi runtime. Luôn mở và kiểm tra source code thực tế trước khi sửa.
2. Không coi cạnh `INFERRED` là sự thật đã xác nhận; phân biệt với `EXTRACTED`.
3. Không tự động sửa code chỉ dựa trên graph.
4. Sau khi thay đổi, tiếp tục rà soát import/export và caller; chạy `npm run lint`, `npm test`, `npm run build` phù hợp với phạm vi thay đổi.
5. Với logic phân quyền, phạm vi đơn vị, khóa chấm điểm và tính điểm, phải kiểm tra luồng frontend lẫn backend và bổ sung/chạy test hồi quy tương ứng.
6. Không đưa Graphify hoặc Python vào dependency/runtime của ứng dụng; không làm thay đổi yêu cầu triển khai LAN không cần Internet.
7. Nếu graph chưa có hoặc đã cũ, chỉ rebuild/update khi câu hỏi cần phân tích quan hệ nhiều bước; với tra cứu một symbol đơn giản, tìm trực tiếp trong source sẽ nhanh hơn.
