use std::{fs, path::Path, process::Command, sync::Mutex};

use tauri::Manager;

#[derive(Clone, serde::Serialize)]
struct StartupStatus {
    progress: u8,
    message: String,
    error: Option<String>,
}

struct StartupProgress(Mutex<StartupStatus>);

fn update_startup_status(app: &tauri::AppHandle, progress: u8, message: impl Into<String>) {
    if let Some(state) = app.try_state::<StartupProgress>() {
        if let Ok(mut status) = state.0.lock() {
            if status.error.is_none() {
                status.progress = status.progress.max(progress.min(99));
                status.message = message.into();
            }
        }
    }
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
    })
}

#[tauri::command]
fn report_startup_progress(app: tauri::AppHandle, progress: u8, message: String) {
    update_startup_status(&app, progress, message);
}

#[tauri::command]
fn complete_startup(app: tauri::AppHandle) -> bool {
    if let Some(state) = app.try_state::<StartupProgress>() {
        if let Ok(mut status) = state.0.lock() {
            if status.error.is_some() {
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
    app.exit(0);
}

#[tauri::command]
fn close_splashscreen(app: tauri::AppHandle) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.center();
        let _ = main.show();
        let _ = main.set_focus();
    }
    if let Some(splash) = app.get_webview_window("splashscreen") {
        let _ = splash.close();
    }
}

pub fn run() {
    let app = tauri::Builder::default()
        .manage(StartupProgress(Mutex::new(StartupStatus {
            progress: 82,
            message: "Đang khởi tạo giao diện ứng dụng...".to_string(),
            error: None,
        })))
        .invoke_handler(tauri::generate_handler![
            get_startup_status,
            report_startup_progress,
            complete_startup,
            exit_application,
            close_splashscreen,
            save_excel_report,
            open_downloads_folder
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|_, _| {});
}
