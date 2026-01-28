use std::sync::Mutex;
use tauri::{Emitter, Manager};

struct PendingOpenUrls(Mutex<Vec<String>>);

#[tauri::command]
fn get_pending_open_urls(state: tauri::State<PendingOpenUrls>) -> Vec<String> {
    let mut urls = state.0.lock().unwrap();
    let result = urls.clone();
    urls.clear();
    result
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .manage(PendingOpenUrls(Mutex::new(Vec::new())))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![get_pending_open_urls])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        #[cfg(target_os = "macos")]
        if let tauri::RunEvent::Opened { urls } = event {
            let state = app_handle.state::<PendingOpenUrls>();
            let mut pending = state.0.lock().unwrap();
            for url in urls {
                if let Ok(path) = url.to_file_path() {
                    if let Some(path_str) = path.to_str() {
                        pending.push(path_str.to_string());
                    }
                }
            }
            // Emit event to frontend if window is ready
            if let Some(window) = app_handle.get_webview_window("main") {
                let _ = window.emit("file-opened", pending.clone());
            }
        }
    });
}
