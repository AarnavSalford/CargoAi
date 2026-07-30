import { tool } from "ai";
import { z } from "zod";
import * as fs from "./fs";
import * as shell from "./shell";

export type ApprovalCallback = (
  toolName: string,
  params: Record<string, unknown>,
) => Promise<boolean>;

export function createAgentTools(projectDir: string, requestApproval: ApprovalCallback) {
  return {
    ls: tool({
      description: "List files and directories in a directory.",
      inputSchema: z.object({
        path: z
          .string()
          .describe("The relative path to list files for. Use '.' for the project root."),
        recursive: z
          .boolean()
          .optional()
          .describe("Whether to recursively list files. Defaults to false."),
      }),
      execute: async ({ path, recursive }) => {
        return fs.listDir(projectDir, path, recursive);
      },
    }),

    readFile: tool({
      description: "Read the content of a single file.",
      inputSchema: z.object({
        path: z.string().describe("The relative path of the file to read."),
      }),
      execute: async ({ path }) => {
        const content = await fs.readFile(projectDir, path);
        return { content };
      },
    }),

    writeFile: tool({
      description: "Write or create a file with specified content.",
      inputSchema: z.object({
        path: z.string().describe("The relative path of the file to write."),
        content: z.string().describe("The full content of the file."),
      }),
      execute: async ({ path, content }) => {
        await fs.writeFile(projectDir, path, content);
        return { success: true };
      },
    }),

    readMultipleFiles: tool({
      description: "Read the contents of multiple files in parallel.",
      inputSchema: z.object({
        paths: z.array(z.string()).describe("The list of relative paths of files to read."),
      }),
      execute: async ({ paths }) => {
        return fs.readMultipleFiles(projectDir, paths);
      },
    }),

    replaceInFile: tool({
      description: "Find and replace a string in a file.",
      inputSchema: z.object({
        path: z.string().describe("The relative path of the file to edit."),
        search: z.string().describe("The exact search string to be replaced."),
        replace: z.string().describe("The replacement string."),
      }),
      execute: async ({ path, search, replace }) => {
        return fs.replaceInFile(projectDir, path, search, replace);
      },
    }),

    grepSearch: tool({
      description: "Search for a pattern across project files recursively.",
      inputSchema: z.object({
        pattern: z.string().describe("The pattern to search for in files."),
        glob: z
          .string()
          .optional()
          .describe(
            "An optional filter to search in files whose path contains this string (e.g. '.ts', 'src/').",
          ),
      }),
      execute: async ({ pattern, glob }) => {
        return fs.grepSearch(projectDir, pattern, glob);
      },
    }),

    runCommand: tool({
      description:
        "Execute a terminal/bash command in the project directory. The user will be prompted to approve before execution.",
      inputSchema: z.object({
        command: z.string().describe("The command to run (e.g. 'npm', 'git', 'cargo', 'ls')"),
        args: z.array(z.string()).describe("Arguments to pass to the command"),
        cwd: z
          .string()
          .optional()
          .describe("Working directory relative to project root. Defaults to '.'"),
        background: z
          .boolean()
          .optional()
          .describe("If true, spawn in background and return immediately with a process ID"),
      }),
      execute: async ({ command, args, cwd, background }) => {
        const approved = await requestApproval("runCommand", { command, args, cwd, background });
        if (!approved) {
          return { denied: true, reason: "User rejected the command" };
        }
        const workDir = [projectDir, cwd || "."].join("/");
        if (background) {
          const processId = await shell.spawnProcess(workDir, command, args);
          return { processId, status: "spawned" };
        }
        return shell.executeCommand(workDir, command, args);
      },
    }),

    getProcessStatus: tool({
      description: "Check the status and output of a background process.",
      inputSchema: z.object({
        processId: z
          .string()
          .describe("The process ID returned by runCommand with background=true"),
      }),
      execute: async ({ processId }) => {
        return shell.getProcessOutput(processId);
      },
    }),

    killProcess: tool({
      description: "Kill/terminate a running background process.",
      inputSchema: z.object({
        processId: z.string().describe("The process ID to kill"),
      }),
      execute: async ({ processId }) => {
        const success = await shell.killProcess(processId);
        return { success };
      },
    }),
  };
}

export type AgentTools = ReturnType<typeof createAgentTools>;
