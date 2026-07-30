mod commands;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(commands::shell::ProcessManager::default())
        .setup(|_app| {
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            commands::fs::fs_list_dir,
            commands::fs::fs_read_file,
            commands::fs::fs_write_file,
            commands::fs::fs_read_multiple,
            commands::fs::fs_replace_in_file,
            commands::fs::fs_grep,
            commands::fs::fs_write_absolute_file,
            commands::shell::shell_execute,
            commands::shell::shell_spawn,
            commands::shell::shell_kill,
            commands::shell::shell_process_output,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
