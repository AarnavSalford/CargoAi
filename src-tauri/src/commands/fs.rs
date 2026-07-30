use std::path::{Path, PathBuf};

#[derive(serde::Serialize)]
pub struct DirEntry {
    name: String,
    path: String,
    is_dir: bool,
    size: u64,
}

#[derive(serde::Serialize)]
pub struct FileResult {
    path: String,
    content: Option<String>,
    error: Option<String>,
}

#[derive(serde::Serialize)]
pub struct ReplaceResult {
    occurrences: usize,
}

#[derive(serde::Serialize)]
pub struct GrepMatch {
    path: String,
    line_number: usize,
    line_content: String,
}

fn resolve_and_validate(base_dir: &str, relative_path: &str) -> Result<PathBuf, String> {
    let base = Path::new(base_dir)
        .canonicalize()
        .map_err(|e| format!("Invalid base directory: {}", e))?;
    
    let joined = base.join(relative_path);
    
    if joined.exists() {
        let canonical = joined.canonicalize().map_err(|e| format!("Failed to canonicalize path: {}", e))?;
        if canonical.starts_with(&base) {
            Ok(canonical)
        } else {
            Err("Path traversal detected: path lies outside the base directory".to_string())
        }
    } else {
        let mut parent = joined.as_path();
        while let Some(p) = parent.parent() {
            if p.exists() {
                let canonical_parent = p.canonicalize().map_err(|e| format!("Failed to canonicalize parent: {}", e))?;
                let relative_to_parent = joined.strip_prefix(p).map_err(|_| "Failed to strip prefix")?;
                let resolved = canonical_parent.join(relative_to_parent);
                if resolved.starts_with(&base) {
                    return Ok(resolved);
                } else {
                    return Err("Path traversal detected: path lies outside the base directory".to_string());
                }
            }
            parent = p;
        }
        Err("No valid parent directory found".to_string())
    }
}

#[tauri::command]
pub fn fs_list_dir(base_dir: &str, relative_path: &str, recursive: bool) -> Result<Vec<DirEntry>, String> {
    let resolved = resolve_and_validate(base_dir, relative_path)?;
    let base_path = Path::new(base_dir).canonicalize().map_err(|e| e.to_string())?;

    let mut entries = Vec::new();
    if recursive {
        let walker = walkdir::WalkDir::new(&resolved)
            .into_iter()
            .filter_entry(|e| {
                let name = e.file_name().to_string_lossy();
                name != ".git" && name != "node_modules" && name != "target" && name != "dist" && name != "build"
            });

        for entry in walker.filter_map(|e| e.ok()) {
            if entry.path() == resolved {
                continue;
            }
            let path = entry.path();
            let relative = path.strip_prefix(&base_path)
                .map_err(|_| "Failed to strip prefix")?
                .to_string_lossy()
                .into_owned();
            let metadata = entry.metadata().map_err(|e| e.to_string())?;
            entries.push(DirEntry {
                name: entry.file_name().to_string_lossy().into_owned(),
                path: relative,
                is_dir: entry.file_type().is_dir(),
                size: metadata.len(),
            });
        }
    } else {
        let read_dir = std::fs::read_dir(&resolved).map_err(|e| e.to_string())?;
        for entry in read_dir {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            let relative = path.strip_prefix(&base_path)
                .map_err(|_| "Failed to strip prefix")?
                .to_string_lossy()
                .into_owned();
            let metadata = entry.metadata().map_err(|e| e.to_string())?;
            entries.push(DirEntry {
                name: entry.file_name().to_string_lossy().into_owned(),
                path: relative,
                is_dir: metadata.is_dir(),
                size: metadata.len(),
            });
        }
    }
    Ok(entries)
}

#[tauri::command]
pub fn fs_read_file(base_dir: &str, relative_path: &str) -> Result<String, String> {
    let resolved = resolve_and_validate(base_dir, relative_path)?;
    std::fs::read_to_string(resolved).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn fs_write_file(base_dir: &str, relative_path: &str, content: &str) -> Result<(), String> {
    let resolved = resolve_and_validate(base_dir, relative_path)?;
    if let Some(parent) = resolved.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::write(resolved, content).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn fs_read_multiple(base_dir: &str, relative_paths: Vec<String>) -> Result<Vec<FileResult>, String> {
    let mut results = Vec::new();
    for rel_path in relative_paths {
        match resolve_and_validate(base_dir, &rel_path) {
            Ok(resolved) => {
                match std::fs::read_to_string(resolved) {
                    Ok(content) => {
                        results.push(FileResult {
                            path: rel_path,
                            content: Some(content),
                            error: None,
                        });
                    }
                    Err(e) => {
                        results.push(FileResult {
                            path: rel_path,
                            content: None,
                            error: Some(e.to_string()),
                        });
                    }
                }
            }
            Err(e) => {
                results.push(FileResult {
                    path: rel_path,
                    content: None,
                    error: Some(e),
                });
            }
        }
    }
    Ok(results)
}

#[tauri::command]
pub fn fs_replace_in_file(
    base_dir: &str,
    relative_path: &str,
    search: &str,
    replace: &str,
) -> Result<ReplaceResult, String> {
    let resolved = resolve_and_validate(base_dir, relative_path)?;
    let content = std::fs::read_to_string(&resolved).map_err(|e| e.to_string())?;
    
    let occurrences = content.matches(search).count();
    if occurrences > 0 {
        let new_content = content.replace(search, replace);
        std::fs::write(resolved, new_content).map_err(|e| e.to_string())?;
    }
    
    Ok(ReplaceResult { occurrences })
}

#[tauri::command]
pub fn fs_grep(
    base_dir: &str,
    pattern: &str,
    glob_filter: Option<String>,
) -> Result<Vec<GrepMatch>, String> {
    let base_path = Path::new(base_dir).canonicalize().map_err(|e| e.to_string())?;
    let mut matches = Vec::new();
    
    let walker = walkdir::WalkDir::new(&base_path)
        .into_iter()
        .filter_entry(|e| {
            let name = e.file_name().to_string_lossy();
            name != ".git" && name != "node_modules" && name != "target" && name != "dist" && name != "build"
        });

    for entry in walker.filter_map(|e| e.ok()) {
        if entry.file_type().is_file() {
            let path = entry.path();
            
            if let Some(ref filter) = glob_filter {
                let path_str = path.to_string_lossy();
                let cleaned_filter = filter.replace("*", "");
                if !path_str.contains(&cleaned_filter) {
                    continue;
                }
            }
            
            if let Ok(content) = std::fs::read_to_string(path) {
                for (idx, line) in content.lines().enumerate() {
                    if line.contains(pattern) {
                        let relative = path.strip_prefix(&base_path)
                            .map_err(|_| "Failed to strip prefix")?
                            .to_string_lossy()
                            .into_owned();
                        matches.push(GrepMatch {
                            path: relative,
                            line_number: idx + 1,
                            line_content: line.to_string(),
                        });
                        
                        if matches.len() >= 500 {
                            return Ok(matches);
                        }
                    }
                }
            }
        }
    }
    
    Ok(matches)
}

#[tauri::command]
pub fn fs_write_absolute_file(path: &str, content: &str) -> Result<(), String> {
    std::fs::write(path, content).map_err(|e| e.to_string())
}
