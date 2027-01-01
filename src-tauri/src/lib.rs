use std::{
    fs::{self, OpenOptions},
    io::{self, Read, Write},
    net::{SocketAddr, TcpStream},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    thread,
    time::{Duration, Instant},
};

use tauri::Manager;

struct LocalApiProcess {
    child: Mutex<Option<Child>>,
    #[cfg(windows)]
    job: Mutex<Option<WindowsJobObject>>,
    shutting_down: AtomicBool,
}

#[cfg(windows)]
struct WindowsJobObject(usize);

#[cfg(windows)]
impl Drop for WindowsJobObject {
    fn drop(&mut self) {
        use windows_sys::Win32::Foundation::CloseHandle;
        if self.0 != 0 {
            unsafe {
                CloseHandle(self.0 as windows_sys::Win32::Foundation::HANDLE);
            }
        }
    }
}

#[cfg(windows)]
fn create_kill_on_close_job(child: &Child) -> io::Result<WindowsJobObject> {
    use std::{mem, os::windows::io::AsRawHandle, ptr};
    use windows_sys::Win32::{
        Foundation::{CloseHandle, HANDLE},
        System::JobObjects::{
            AssignProcessToJobObject, CreateJobObjectW, SetInformationJobObject,
            JobObjectExtendedLimitInformation, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
            JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
        },
    };

    unsafe {
        let job = CreateJobObjectW(ptr::null(), ptr::null());
        if job.is_null() {
            return Err(io::Error::last_os_error());
        }

        let mut limits: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = mem::zeroed();
        limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        let configured = SetInformationJobObject(
            job,
            JobObjectExtendedLimitInformation,
            &limits as *const _ as *const _,
            mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
        );
        if configured == 0 {
            let error = io::Error::last_os_error();
            CloseHandle(job);
            return Err(error);
        }

        let assigned = AssignProcessToJobObject(job, child.as_raw_handle() as HANDLE);
        if assigned == 0 {
            let error = io::Error::last_os_error();
            CloseHandle(job);
            return Err(error);
        }

        Ok(WindowsJobObject(job as usize))
    }
}

#[derive(Clone, serde::Serialize)]
struct StartupStatus {
    progress: u8,
    message: String,
    error: Option<String>,
    backend_ready: bool,
    frontend_ready: bool,
}

struct StartupProgress(Mutex<StartupStatus>);

fn update_startup_status(
    app: &tauri::AppHandle,
    progress: u8,
    message: impl Into<String>,
) {
    if let Some(state) = app.try_state::<StartupProgress>() {
        if let Ok(mut status) = state.0.lock() {
            // Keep startup errors visible; otherwise progress is monotonic.
            if status.error.is_none() {
                status.progress = status.progress.max(progress.min(99));
                status.message = message.into();
            }
        }
    }
}

fn set_startup_error(app: &tauri::AppHandle, error: impl ToString) {
    if let Some(state) = app.try_state::<StartupProgress>() {
        if let Ok(mut status) = state.0.lock() {
            status.message = "Không thể khởi động dịch vụ dữ liệu".to_string();
            status.error = Some(error.to_string());
        }
    }
}

fn mark_backend_ready(app: &tauri::AppHandle) {
    if let Some(state) = app.try_state::<StartupProgress>() {
        if let Ok(mut status) = state.0.lock() {
            status.backend_ready = true;
            if status.frontend_ready && status.error.is_none() {
                status.progress = 100;
                status.message = "Hoàn tất. Đang mở màn hình đăng nhập...".to_string();
            }
        }
    }
}

fn is_writable_directory(path: &Path) -> bool {
    if fs::create_dir_all(path).is_err() {
        return false;
    }

    let probe = path.join(format!(".write-check-{}.tmp", std::process::id()));
    match OpenOptions::new().write(true).create_new(true).open(&probe) {
        Ok(file) => {
            drop(file);
            let _ = fs::remove_file(probe);
            true
        }
        Err(_) => false,
    }
}

fn local_api_health_check() -> io::Result<bool> {
    let address: SocketAddr = "127.0.0.1:3001".parse().expect("valid loopback address");
    let mut stream = match TcpStream::connect_timeout(&address, Duration::from_millis(300)) {
        Ok(stream) => stream,
        Err(error) if error.kind() == io::ErrorKind::ConnectionRefused || error.kind() == io::ErrorKind::TimedOut => return Ok(false),
        Err(error) => return Err(error),
    };
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.set_write_timeout(Some(Duration::from_secs(2)))?;
    stream.write_all(b"GET /api/health HTTP/1.1\r\nHost: 127.0.0.1:3001\r\nConnection: close\r\n\r\n")?;
    let mut response = String::new();
    stream.read_to_string(&mut response)?;
    Ok(response.starts_with("HTTP/1.1 200") && response.contains("\"service\":\"emulation-backend\""))
}

fn wait_for_local_api(child: &mut Child, log_path: &Path) -> io::Result<()> {
    let deadline = Instant::now() + Duration::from_secs(20);
    loop {
        if let Some(status) = child.try_wait()? {
            return Err(io::Error::other(format!(
                "Dịch vụ SQLite cục bộ đã dừng khi khởi động (mã thoát: {status}). Nhật ký: {}",
                log_path.display()
            )));
        }
        if local_api_health_check()? {
            return Ok(());
        }
        if Instant::now() >= deadline {
            let _ = child.kill();
            let _ = child.wait();
            return Err(io::Error::new(
                io::ErrorKind::TimedOut,
                format!("Không thể khởi động API SQLite tại 127.0.0.1:3001 trong 20 giây. Nhật ký: {}", log_path.display()),
            ));
        }
        thread::sleep(Duration::from_millis(150));
    }
}

fn start_local_api(app: &tauri::AppHandle) -> Result<Option<Child>, Box<dyn std::error::Error>> {
    update_startup_status(app, 8, "Đang xác định thư mục dữ liệu...");
    let resource_dir = app.path().resource_dir()?;
    let executable_dir = std::env::current_exe()?
        .parent()
        .ok_or_else(|| io::Error::other("Không xác định được thư mục ứng dụng."))?
        .to_path_buf();

    // Prefer a logs folder beside the installed executable when it is writable.
    // Program Files is normally protected, so fall back to the per-user AppLocalData folder.
    let preferred_log_dir = executable_dir.join("logs");
    let log_dir = if is_writable_directory(&preferred_log_dir) {
        preferred_log_dir
    } else {
        let fallback = app.path().app_local_data_dir()?.join("logs");
        fs::create_dir_all(&fallback)?;
        fallback
    };
    let log_path = log_dir.join("backend-error.log");
    // Keep only the current launch diagnostics; stale failures from earlier runs
    // must not be mixed into the startup error shown by the splash screen.
    let mut log_file = OpenOptions::new()
        .create(true)
        .write(true)
        .truncate(true)
        .open(&log_path)?;
    writeln!(log_file, "\n[STARTUP] Bắt đầu khởi động backend cục bộ...")?;

    let (working_dir, server_script, node_executable, data_dir) = if cfg!(debug_assertions) {
        let project_root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("..");
        let project_root = project_root.canonicalize()?;
        (
            project_root.clone(),
            project_root.join("dist-server").join("server.cjs"),
            PathBuf::from(if cfg!(windows) { "node.exe" } else { "node" }),
            project_root.join("data"),
        )
    } else {
        // A mutable SQLite database must never live beside the executable or inside
        // Tauri's resource directory: in target/release those paths can coincide with
        // the bundled seed database. Keep runtime data in the per-user app data folder.
        let data_dir = app.path().app_local_data_dir()?.join("data");
        fs::create_dir_all(&data_dir)?;

        // Migrate databases from older builds that stored data beside the executable.
        let legacy_data_dir = executable_dir.join("data");
        for filename in ["app.db", "app.db-wal", "app.db-shm"] {
            let source = legacy_data_dir.join(filename);
            let destination = data_dir.join(filename);
            if !destination.exists() && source.is_file() {
                fs::copy(source, destination)?;
            }
        }

        // Also preserve databases created by the earliest application identifier.
        #[cfg(windows)]
        if let Some(local_app_data) = std::env::var_os("LOCALAPPDATA") {
            let previous_data = PathBuf::from(local_app_data)
                .join("com.demoo.toolkit")
                .join("data");
            for filename in ["app.db", "app.db-wal", "app.db-shm"] {
                let source = previous_data.join(filename);
                let destination = data_dir.join(filename);
                if !destination.exists() && source.is_file() {
                    fs::copy(source, destination)?;
                }
            }
        }

        (
            executable_dir.clone(),
            resource_dir.join("server").join("server.cjs"),
            resource_dir.join("node").join(if cfg!(windows) { "node.exe" } else { "node" }),
            data_dir,
        )
    };

    update_startup_status(app, 20, "Đang kiểm tra thư mục lưu trữ...");

    // Reuse only this application's API; never spawn a duplicate process on port 3001.
    if local_api_health_check()? {
        update_startup_status(app, 78, "Dịch vụ dữ liệu đang chạy. Đang kết nối...");
        return Ok(None);
    }
    let address: SocketAddr = "127.0.0.1:3001".parse().expect("valid loopback address");
    if TcpStream::connect_timeout(&address, Duration::from_millis(200)).is_ok() {
        return Err(io::Error::new(
            io::ErrorKind::AddrInUse,
            format!("Cổng 3001 đang được một dịch vụ khác sử dụng, không phải backend của ứng dụng. Hãy đóng dịch vụ đang chiếm cổng rồi mở lại ứng dụng. Nhật ký: {}", log_path.display()),
        ).into());
    }

    if !server_script.is_file() {
        return Err(io::Error::new(
            io::ErrorKind::NotFound,
            format!("Không tìm thấy backend: {}. Nhật ký: {}", server_script.display(), log_path.display()),
        )
        .into());
    }

    fs::create_dir_all(&data_dir)?;
    update_startup_status(app, 32, "Đang kiểm tra cơ sở dữ liệu SQLite...");
    let database_path = data_dir.join("app.db");
    let seed_database_path = if cfg!(debug_assertions) {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("..").join("data").join("seed-app.db")
    } else {
        resource_dir.join("data").join("app.db")
    };

    // On a fresh installation, copy the clean SQLite snapshot bundled with the app.
    // Existing local data is never overwritten.
    if !database_path.exists() {
        let bundled_database = resource_dir.join("data").join("app.db");
        if bundled_database.is_file() {
            fs::copy(&bundled_database, &database_path)?;
        }
    }

    update_startup_status(app, 45, "Đang chuẩn bị dịch vụ dữ liệu cục bộ...");

    let mut command = Command::new(&node_executable);
    command
        // Keep startup quiet and avoid loading development diagnostics in the packaged app.
        .arg("--no-warnings")
        .arg("--no-deprecation")
        .arg(&server_script)
        .current_dir(&working_dir)
        .env("NODE_ENV", "production")
        .env("LOCAL_ONLY", "1")
        .env("API_HOST", "127.0.0.1")
        .env("PORT", "3001")
        .env("SQLITE_DB_PATH", &database_path)
        .env("SQLITE_SEED_DB_PATH", &seed_database_path)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::from(log_file));

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000); // CREATE_NO_WINDOW
    }

    update_startup_status(app, 58, "Đang khởi chạy Node.js và API nội bộ...");
    let mut child = command.spawn()?;
    update_startup_status(app, 68, "Đang chờ API kết nối với SQLite...");
    if let Err(error) = wait_for_local_api(&mut child, &log_path) {
        let _ = child.kill();
        let _ = child.wait();
        let details = fs::read_to_string(&log_path).unwrap_or_default();
        let recent_lines = details.lines().rev().take(12).collect::<Vec<_>>();
        let recent_details = recent_lines.into_iter().rev().collect::<Vec<_>>().join("\n");
        let message = if recent_details.trim().is_empty() {
            format!("{error} Nhật ký: {}", log_path.display())
        } else {
            format!("{error}\nNhật ký: {}\nChi tiết backend:\n{recent_details}", log_path.display())
        };
        return Err(io::Error::other(message).into());
    }

    update_startup_status(app, 78, "Dịch vụ dữ liệu đã sẵn sàng. Đang tải giao diện...");
    Ok(Some(child))
}


#[tauri::command]
fn save_excel_report(
    app: tauri::AppHandle,
    file_name: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let file_name = Path::new(&file_name)
        .file_name()
        .filter(|name| !name.is_empty())
        .ok_or_else(|| "Tên tệp không hợp lệ.".to_string())?
        .to_string_lossy()
        .into_owned();
    if !file_name.to_ascii_lowercase().ends_with(".xlsx") {
        return Err("Chỉ chấp nhận tệp Excel .xlsx.".to_string());
    }

    let downloads_dir = app.path().download_dir().map_err(|error| error.to_string())?;
    fs::create_dir_all(&downloads_dir).map_err(|error| error.to_string())?;
    let requested_path = Path::new(&file_name);
    let stem = requested_path
        .file_stem()
        .unwrap_or_else(|| std::ffi::OsStr::new("bao-cao"))
        .to_string_lossy();
    let extension = requested_path
        .extension()
        .unwrap_or_else(|| std::ffi::OsStr::new("xlsx"))
        .to_string_lossy();
    let mut file_path = downloads_dir.join(&file_name);
    let mut suffix = 1_u32;
    while file_path.exists() {
        file_path = downloads_dir.join(format!("{stem} ({suffix}).{extension}"));
        suffix += 1;
    }
    fs::write(&file_path, bytes).map_err(|error| error.to_string())?;
    Ok(file_path.to_string_lossy().into_owned())
}

#[tauri::command]
fn open_downloads_folder(app: tauri::AppHandle) -> Result<(), String> {
    let downloads_dir = app.path().download_dir().map_err(|error| error.to_string())?;
    fs::create_dir_all(&downloads_dir).map_err(|error| error.to_string())?;

    #[cfg(target_os = "windows")]
    let result = Command::new("explorer").arg(&downloads_dir).spawn();
    #[cfg(target_os = "macos")]
    let result = Command::new("open").arg(&downloads_dir).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let result = Command::new("xdg-open").arg(&downloads_dir).spawn();

    result.map(|_| ()).map_err(|error| error.to_string())
}

#[tauri::command]
fn get_startup_status(state: tauri::State<'_, StartupProgress>) -> StartupStatus {
    state.0.lock().map(|status| status.clone()).unwrap_or(StartupStatus {
        progress: 0,
        message: "Đang khởi tạo ứng dụng...".to_string(),
        error: Some("Không đọc được trạng thái khởi động.".to_string()),
        backend_ready: false,
        frontend_ready: false,
    })
}

#[tauri::command]
fn report_startup_progress(
    app: tauri::AppHandle,
    progress: u8,
    message: String,
) {
    update_startup_status(&app, progress, message);
}

#[tauri::command]
fn complete_startup(app: tauri::AppHandle) -> bool {
    if let Some(state) = app.try_state::<StartupProgress>() {
        if let Ok(mut status) = state.0.lock() {
            status.frontend_ready = true;
            if status.error.is_some() || !status.backend_ready {
                return false;
            }
            status.progress = 100;
            status.message = "Hoàn tất. Đang mở màn hình đăng nhập...".to_string();
            return true;
        }
    }
    false
}

#[tauri::command]
fn exit_application(app: tauri::AppHandle) {
    // Exit the native application; RunEvent::Exit also terminates the managed local API.
    app.exit(0);
}

#[tauri::command]
fn close_splashscreen(app: tauri::AppHandle) {
    // The main WebView has already mounted and completed its initial data bootstrap.
    // Show it before closing the native splash to avoid a blank-window flash.
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.center();
        let _ = main.show();
        let _ = main.set_focus();
    }
    if let Some(splash) = app.get_webview_window("splashscreen") {
        let _ = splash.close();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_startup_status,
            report_startup_progress,
            complete_startup,
            exit_application,
            close_splashscreen,
            save_excel_report,
            open_downloads_folder
        ])
        .setup(|app| {
            app.manage(StartupProgress(Mutex::new(StartupStatus {
                progress: 0,
                message: "Đang khởi tạo ứng dụng Tauri...".to_string(),
                error: None,
                backend_ready: false,
                frontend_ready: false,
            })));

            // Register process state first, then start the local API on a background
            // thread. This lets the Tauri window/WebView appear without waiting for
            // Node.js, Express and SQLite initialization to finish.
            app.manage(LocalApiProcess {
                child: Mutex::new(None),
                #[cfg(windows)]
                job: Mutex::new(None),
                shutting_down: AtomicBool::new(false),
            });

            let app_handle = app.handle().clone();
            thread::Builder::new()
                .name("local-api-startup".into())
                .spawn(move || {
                    match start_local_api(&app_handle) {
                        Ok(mut child) => {
                            let state = app_handle.state::<LocalApiProcess>();
                            if state.shutting_down.load(Ordering::SeqCst) {
                                if let Some(process) = child.as_mut() {
                                    let _ = process.kill();
                                    let _ = process.wait();
                                }
                                return;
                            }

                            // Windows closes this Job Object automatically when the
                            // Tauri process exits, killing the backend even on a crash.
                            #[cfg(windows)]
                            let job = match child.as_ref() {
                                Some(process) => match create_kill_on_close_job(process) {
                                    Ok(job) => Some(job),
                                    Err(error) => {
                                        if let Some(process) = child.as_mut() {
                                            let _ = process.kill();
                                            let _ = process.wait();
                                        }
                                        set_startup_error(
                                            &app_handle,
                                            format!("Không thể thiết lập cơ chế tự dọn tiến trình backend: {error}"),
                                        );
                                        return;
                                    }
                                },
                                None => None,
                            };

                            match state.child.lock() {
                                Ok(mut slot) => {
                                    *slot = child;
                                    #[cfg(windows)]
                                    if let Ok(mut job_slot) = state.job.lock() {
                                        *job_slot = job;
                                    }
                                    drop(slot);
                                    mark_backend_ready(&app_handle);
                                }
                                Err(_) => {
                                    if let Some(process) = child.as_mut() {
                                        let _ = process.kill();
                                        let _ = process.wait();
                                    }
                                }
                            }
                        }
                        Err(error) => {
                            eprintln!("Không thể khởi động backend cục bộ: {error}");
                            set_startup_error(&app_handle, error);
                        }
                    }
                })?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            if let Some(state) = app_handle.try_state::<LocalApiProcess>() {
                state.shutting_down.store(true, Ordering::SeqCst);
                if let Ok(mut slot) = state.child.lock() {
                    if let Some(mut child) = slot.take() {
                        let _ = child.kill();
                        let _ = child.wait();
                    }
                }
                #[cfg(windows)]
                if let Ok(mut job) = state.job.lock() {
                    // Closing the job is a final safeguard for any remaining descendants.
                    job.take();
                }
            }
        }
    });
}
