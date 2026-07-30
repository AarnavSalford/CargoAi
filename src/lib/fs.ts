import { invoke } from "@tauri-apps/api/core";

export interface DirEntry {
  name: string;
  path: string;
  is_dir: boolean;
  size: number;
}

export interface FileResult {
  path: string;
  content?: string;
  error?: string;
}

export interface ReplaceResult {
  occurrences: number;
}

export interface GrepMatch {
  path: string;
  line_number: number;
  line_content: string;
}

export async function listDir(
  baseDir: string,
  relativePath: string,
  recursive = false,
): Promise<DirEntry[]> {
  return invoke<DirEntry[]>("fs_list_dir", {
    baseDir,
    relativePath,
    recursive,
  });
}

export async function readFile(baseDir: string, relativePath: string): Promise<string> {
  return invoke<string>("fs_read_file", {
    baseDir,
    relativePath,
  });
}

export async function writeFile(
  baseDir: string,
  relativePath: string,
  content: string,
): Promise<void> {
  return invoke<void>("fs_write_file", {
    baseDir,
    relativePath,
    content,
  });
}

export async function readMultipleFiles(
  baseDir: string,
  relativePaths: string[],
): Promise<FileResult[]> {
  return invoke<FileResult[]>("fs_read_multiple", {
    baseDir,
    relativePaths,
  });
}

export async function replaceInFile(
  baseDir: string,
  relativePath: string,
  search: string,
  replace: string,
): Promise<ReplaceResult> {
  return invoke<ReplaceResult>("fs_replace_in_file", {
    baseDir,
    relativePath,
    search,
    replace,
  });
}

export async function grepSearch(
  baseDir: string,
  pattern: string,
  globFilter?: string,
): Promise<GrepMatch[]> {
  return invoke<GrepMatch[]>("fs_grep", {
    baseDir,
    pattern,
    globFilter,
  });
}

export async function writeAbsoluteFile(path: string, content: string): Promise<void> {
  return invoke<void>("fs_write_absolute_file", {
    path,
    content,
  });
}
