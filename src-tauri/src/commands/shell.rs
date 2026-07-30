use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::process::{Child, Stdio};
use std::io::Read;
use std::path::Path;
use std::time::Instant;

pub struct ProcessHandle {
    child: Child,
    stdout_buf: Arc<Mutex<Vec<u8>>>,
    stderr_buf: Arc<Mutex<Vec<u8>>>,
}

pub struct ProcessManager {
    pub processes: Mutex<HashMap<String, ProcessHandle>>,
}

impl Default for ProcessManager {
    fn default() -> Self {
        Self {
            processes: Mutex::new(HashMap::new()),
        }
    }
}

#[derive(serde::Serialize)]
pub struct CommandOutput {
    stdout: String,
    stderr: String,
    exit_code: Option<i32>,
    duration_ms: u64,
}

#[derive(serde::Serialize)]
pub struct SpawnResult {
    process_id: String,
}

#[derive(serde::Serialize)]
pub struct ProcessStatus {
    running: bool,
    stdout: String,
    stderr: String,
    exit_code: Option<i32>,
}

#[tauri::command]
pub async fn shell_execute(
    cwd: &str,
    command: &str,
    args: Vec<String>,
    _timeout_ms: Option<u64>,
) -> Result<CommandOutput, String> {
    let path = Path::new(cwd)
        .canonicalize()
        .map_err(|e| format!("Invalid working directory '{}': {}", cwd, e))?;

    // Security check
    if command == "sudo" || args.contains(&"sudo".to_string()) {
        return Err("Execution of sudo commands is blocked".to_string());
    }

    let start = Instant::now();

    // Windows compatibility
    let mut cmd = if cfg!(target_os = "windows") {
        let mut c = std::process::Command::new("cmd");
        c.arg("/C").arg(command);
        c
    } else {
        std::process::Command::new(command)
    };

    if !cfg!(target_os = "windows") {
        cmd.args(&args);
    } else {
        for arg in &args {
            cmd.arg(arg);
        }
    }

    let output = cmd
        .current_dir(&path)
        .output()
        .map_err(|e| format!("Failed to execute command: {}", e))?;

    let duration_ms = start.elapsed().as_millis() as u64;

    Ok(CommandOutput {
        stdout: String::from_utf8_lossy(&output.stdout).to_string(),
        stderr: String::from_utf8_lossy(&output.stderr).to_string(),
        exit_code: output.status.code(),
        duration_ms,
    })
}

#[tauri::command]
pub async fn shell_spawn(
    cwd: &str,
    command: &str,
    args: Vec<String>,
    state: tauri::State<'_, ProcessManager>,
) -> Result<SpawnResult, String> {
    let path = Path::new(cwd)
        .canonicalize()
        .map_err(|e| format!("Invalid working directory '{}': {}", cwd, e))?;

    // Security check
    if command == "sudo" || args.contains(&"sudo".to_string()) {
        return Err("Execution of sudo commands is blocked".to_string());
    }

    // Windows compatibility
    let mut cmd = if cfg!(target_os = "windows") {
        let mut c = std::process::Command::new("cmd");
        c.arg("/C").arg(command);
        c
    } else {
        std::process::Command::new(command)
    };

    if !cfg!(target_os = "windows") {
        cmd.args(&args);
    } else {
        for arg in &args {
            cmd.arg(arg);
        }
    }

    let mut child = cmd
        .current_dir(path)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn process: {}", e))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    let stdout_buf = Arc::new(Mutex::new(Vec::new()));
    let stderr_buf = Arc::new(Mutex::new(Vec::new()));

    if let Some(mut out) = stdout {
        let stdout_buf_clone = stdout_buf.clone();
        std::thread::spawn(move || {
            let mut buffer = [0; 1024];
            while let Ok(n) = out.read(&mut buffer) {
                if n == 0 { break; }
                if let Ok(mut buf) = stdout_buf_clone.lock() {
                    buf.extend_from_slice(&buffer[..n]);
                }
            }
        });
    }

    if let Some(mut err) = stderr {
        let stderr_buf_clone = stderr_buf.clone();
        std::thread::spawn(move || {
            let mut buffer = [0; 1024];
            while let Ok(n) = err.read(&mut buffer) {
                if n == 0 { break; }
                if let Ok(mut buf) = stderr_buf_clone.lock() {
                    buf.extend_from_slice(&buffer[..n]);
                }
            }
        });
    }

    let process_id = format!(
        "proc-{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis())
            .unwrap_or(0)
    );

    if let Ok(mut procs) = state.processes.lock() {
        procs.insert(
            process_id.clone(),
            ProcessHandle {
                child,
                stdout_buf,
                stderr_buf,
            },
        );
    }

    Ok(SpawnResult { process_id })
}

#[tauri::command]
pub async fn shell_kill(
    process_id: &str,
    state: tauri::State<'_, ProcessManager>,
) -> Result<bool, String> {
    if let Ok(mut procs) = state.processes.lock() {
        if let Some(mut handle) = procs.remove(process_id) {
            let _ = handle.child.kill();
            return Ok(true);
        }
    }
    Ok(false)
}

#[tauri::command]
pub async fn shell_process_output(
    process_id: &str,
    state: tauri::State<'_, ProcessManager>,
) -> Result<ProcessStatus, String> {
    let mut running = false;
    let mut exit_code = None;
    let mut stdout = String::new();
    let mut stderr = String::new();

    let mut remove_proc = false;

    if let Ok(mut procs) = state.processes.lock() {
        if let Some(handle) = procs.get_mut(process_id) {
            match handle.child.try_wait() {
                Ok(Some(status)) => {
                    running = false;
                    exit_code = status.code();
                    remove_proc = true;
                }
                Ok(None) => {
                    running = true;
                }
                Err(_) => {
                    running = false;
                    remove_proc = true;
                }
            }

            if let Ok(buf) = handle.stdout_buf.lock() {
                stdout = String::from_utf8_lossy(&buf).to_string();
            }
            if let Ok(buf) = handle.stderr_buf.lock() {
                stderr = String::from_utf8_lossy(&buf).to_string();
            }
        } else {
            return Err("Process not found".to_string());
        }

        if remove_proc {
            procs.remove(process_id);
        }
    }

    Ok(ProcessStatus {
        running,
        stdout,
        stderr,
        exit_code,
    })
}
