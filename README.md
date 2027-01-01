# Phần mềm đánh giá chất lượng cán bộ, đảng viên

Ứng dụng desktop xây dựng bằng React, Vite, Node.js, SQLite và Tauri 2. Tài liệu này hướng dẫn chuẩn bị môi trường trên **Windows** để phát triển, chạy thử và đóng gói ứng dụng.

## 1. Yêu cầu hệ thống

- Windows 10 hoặc Windows 11, kiến trúc x64.
- Kết nối Internet trong lần đầu cài công cụ và tải các package.
- Quyền cài đặt phần mềm trên máy.

## 2. Các công cụ cần cài để phát triển và build

Cài đặt theo thứ tự dưới đây.

### 2.1. Microsoft C++ Build Tools

Tauri trên Windows sử dụng bộ biên dịch MSVC để biên dịch mã Rust.

- Tải: https://visualstudio.microsoft.com/visual-cpp-build-tools/
- Trong Visual Studio Installer, chọn workload **Desktop development with C++**.
- Đảm bảo có MSVC x64/x86 build tools (MSVC v143 hoặc phiên bản mới hơn tương thích) và Windows 10/11 SDK.

### 2.2. WebView2 Runtime

Tauri sử dụng Microsoft Edge WebView2 để hiển thị giao diện ứng dụng (Windows 10/11 thường đã có WebView2 Runtime; nếu máy chưa có thì cài bổ sung).

- Tải: https://developer.microsoft.com/microsoft-edge/webview2/
- Chọn **Evergreen Bootstrapper** hoặc **Evergreen Standalone Installer**.

### 2.3. Rust

Rust được dùng để biên dịch phần native của Tauri.

- Trang cài đặt chính thức: https://www.rust-lang.org/tools/install
- Tải rustup cho Windows: https://win.rustup.rs/
- Cài toolchain MSVC (khuyến nghị):
  ```powershell
  rustup default stable-x86_64-pc-windows-msvc
  ```
- Dự án khai báo Rust tối thiểu **1.92** trong `src-tauri/Cargo.toml`.

Kiểm tra:

```powershell
rustc --version
cargo --version
```

### 2.4. Node.js và npm

Node.js dùng để chạy Vite, build backend và chuẩn bị runtime Node.js được đóng gói cùng ứng dụng.

- Tải bản LTS: https://nodejs.org/en/download/
- Yêu cầu thực tế: **Node.js 22.12 trở lên**. Script đóng gói runtime của dự án yêu cầu tối thiểu 22.5; dùng 22.12+ cũng đáp ứng yêu cầu của Vite 8.
- npm được cài kèm Node.js.

Kiểm tra:

```powershell
node --version
npm --version
```

### 2.5. Git (nếu lấy mã nguồn bằng clone)

- Tải: https://git-scm.com/download/win
- Nếu tải source dưới dạng ZIP từ GitHub thì không bắt buộc cài Git.

## 3. Lấy mã nguồn và cài dependencies

Mở PowerShell tại thư mục muốn lưu dự án:

```powershell
git clone https://github.com/taintp21/danhgiachatluong.git
cd danhgiachatluong
npm ci
```

Nếu đã có source code thì chỉ cần mở terminal tại thư mục gốc dự án và chạy `npm ci`.

## 4. Cấu hình môi trường bằng `.env`

Dự án đọc cấu hình backend từ `.env` ở thư mục gốc thông qua dotenv. Tạo file làm việc:

```powershell
Copy-Item .env.example .env
```

### Các biến cấu hình

| Biến                  | Mục đích                                                                           |
| --------------------- | ---------------------------------------------------------------------------------- |
| `PORT`                | Cổng API Express, mặc định 3001.                                                   |
| `API_HOST`            | Địa chỉ lắng nghe. `127.0.0.1` chỉ máy hiện tại; `0.0.0.0` cho máy chủ LAN.        |
| `LOCAL_ONLY`          | Đặt `1` để giới hạn loopback; đặt `0` khi máy chủ cần nhận kết nối LAN.            |
| `CORS_ORIGINS`        | Danh sách origin WebApp được phép, phân tách bằng dấu phẩy.                        |
| `SQLITE_DB_PATH`      | Đường dẫn SQLite đang sử dụng; mặc định `data/app.db`.                             |
| `SQLITE_SEED_DB_PATH` | Đường dẫn DB mẫu để khởi tạo; mặc định `data/seed-app.db`.                         |
| `AUTH_SECRET`         | Khóa bí mật ký token, chỉ backend đọc. Nên tạo chuỗi ngẫu nhiên riêng cho máy chủ. |
| `VITE_API_BASE`       | URL API mà frontend gọi. Để trống nếu WebApp và API cùng origin.                   |

### Lưu ý bảo mật và triển khai

- Chỉ backend được đọc `AUTH_SECRET` và đường dẫn SQLite. Không đổi chúng thành biến `VITE_*`: các biến có tiền tố này sẽ được đưa vào bundle trình duyệt.
- `.env` đã bị Git ignore; chỉ commit `.env.example`, tuyệt đối không commit file `.env` thực tế.
- Có thể tạo khóa bằng lệnh: `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Nếu thay `AUTH_SECRET`, token hiện tại mất hiệu lực và người dùng cần đăng nhập lại.
- Máy chủ LAN: đặt `API_HOST=0.0.0.0`, `LOCAL_ONLY=0`, giới hạn `CORS_ORIGINS` theo đúng origin WebApp và chỉ mở cổng API trên firewall cho mạng nội bộ cần thiết. Không mở cổng SQLite ra mạng.
- Nếu Express phục vụ cả frontend và API cùng origin, để `VITE_API_BASE=` trống. Nếu frontend ở máy/địa chỉ khác, đặt `VITE_API_BASE` trước khi build frontend; đây là cấu hình công khai ở thời điểm build, không phải bí mật.
- Bản Tauri hiện khởi chạy backend SQLite loopback riêng và tự truyền đường dẫn DB an toàn từ Rust; `.env` của Web/LAN không được dùng để chuyển DB desktop sang máy khác.

Chạy backend sau khi tạo `.env`:

```powershell
npm run server
```

## 5. Chạy ứng dụng trong môi trường phát triển

```powershell
npm run tauri:dev
```

Lệnh này khởi động giao diện Vite và backend cục bộ để chạy ứng dụng Tauri.

## 6. Tạo lại bộ icon ứng dụng

Khi thay đổi hình biểu tượng, dùng file PNG nguồn `public/assets/main_icon.png` (nên là ảnh vuông, độ phân giải cao; khuyến nghị 1024×1024) và chạy tại thư mục gốc dự án:

```powershell
npx tauri icon public/assets/main_icon.png --output src-tauri/icons
```

Lệnh trên tạo lại các kích thước icon cần thiết cho Windows và các định dạng được Tauri hỗ trợ trong `src-tauri/icons/`. Đây là thư mục đang được khai báo trong `src-tauri/tauri.conf.json`; không cần tự đổi tên hoặc chép thủ công từng file.

Sau khi tạo icon, build lại bộ cài:

```powershell
npm run tauri:build
```

## 7. Đóng gói ứng dụng Windows

Chạy tại thư mục gốc dự án:

```powershell
npm run tauri:build
```

Quy trình build được cấu hình trong `src-tauri/tauri.conf.json`, tự động thực hiện:

1. Build frontend React/Vite.
2. Bundle backend thành `dist-server/server.cjs`.
3. Chạy `scripts/prepare-tauri-runtime.mjs` để kiểm tra Node.js và sao chép `node.exe` hiện tại vào `src-tauri/binaries/node.exe`.
4. Tạo gói cài đặt Tauri.

Các gói cài đặt thường nằm trong:

```text
src-tauri/target/release/bundle/
```

**Lưu ý:** Script `prepare-tauri-runtime.mjs` hiện chỉ hỗ trợ build trên Windows và sẽ kiểm tra `data/seed-app.db` trước khi đóng gói. Không xóa file `src-tauri/binaries/node.exe` sau khi đã chuẩn bị runtime nếu chưa hiểu rõ quy trình build.

## 8. Máy người dùng cuối cần cài gì?

Nếu chỉ cài và sử dụng bộ cài đã build, người dùng **không cần** cài Node.js, npm, Rust, Git hay Visual Studio Build Tools. Ứng dụng đã đóng gói backend và Node.js runtime riêng.

Thành phần hệ thống cần lưu ý là **Microsoft Edge WebView2 Runtime**. Windows 10/11 thường đã có sẵn; nếu thiếu, cài từ trang chính thức ở mục 2.2.

## 9. Kiểm tra nhanh khi gặp lỗi

| Hiện tượng                                                | Cần kiểm tra                                                  |
| --------------------------------------------------------- | ------------------------------------------------------------- |
| Không tìm thấy `link.exe`, `cl.exe` hoặc lỗi MSVC         | Cài workload **Desktop development with C++** và Windows SDK. |
| Cargo/Rust báo thiếu target hoặc linker                   | Kiểm tra Rust MSVC toolchain và Build Tools.                  |
| Script báo Node.js không đủ phiên bản                     | Cài Node.js 22.12+ rồi mở terminal mới.                       |
| Script báo không hỗ trợ platform                          | Chạy lệnh build trên Windows.                                 |
| Không tìm thấy `data/seed-app.db`                         | Kiểm tra file seed database trong source trước khi build.     |
| Ứng dụng không hiển thị giao diện hoặc báo thiếu WebView2 | Cài Microsoft Edge WebView2 Runtime.                          |

## 10. Liên kết tải chính thức

- [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)
- [Rust / rustup](https://www.rust-lang.org/tools/install)
- [Node.js](https://nodejs.org/en/download/)
- [Git for Windows](https://git-scm.com/download/win)
- [Tauri 2 – Prerequisites](https://v2.tauri.app/start/prerequisites/)
