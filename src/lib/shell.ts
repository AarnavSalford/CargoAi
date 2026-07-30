import { invoke } from "@tauri-apps/api/core";

export interface CommandOutput {
  stdout: string;
  stderr: string;
  exit_code: number | null;
  duration_ms: number;
}

export interface ProcessStatus {
  running: boolean;
  stdout: string;
  stderr: string;
  exit_code: number | null;
}

export async function executeCommand(
  cwd: string,
  command: string,
  args: string[],
  timeoutMs?: number,
): Promise<CommandOutput> {
  return invoke("shell_execute", {
    cwd,
    command,
    args,
    timeout_ms: timeoutMs ?? null,
  });
}

export async function spawnProcess(cwd: string, command: string, args: string[]): Promise<string> {
  const result = await invoke<{ process_id: string }>("shell_spawn", {
    cwd,
    command,
    args,
  });
  return result.process_id;
}

export async function killProcess(processId: string): Promise<boolean> {
  return invoke("shell_kill", { process_id: processId });
}

export async function getProcessOutput(processId: string): Promise<ProcessStatus> {
  return invoke("shell_process_output", { process_id: processId });
}
