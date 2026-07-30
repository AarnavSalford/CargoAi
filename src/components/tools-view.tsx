import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FolderOpen,
  FileText,
  FileUp,
  Files,
  FileCode,
  Search,
  Terminal,
  Play,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import type { MessageType } from "@/types";

type ToolCallType = NonNullable<MessageType["tools"]>[number];

const TOOL_ICONS: Record<string, React.ComponentType<any>> = {
  ls: FolderOpen,
  readFile: FileText,
  writeFile: FileUp,
  readMultipleFiles: Files,
  replaceInFile: FileCode,
  grepSearch: Search,
  runCommand: Terminal,
  getProcessStatus: Play,
  killProcess: XCircle,
};

const ToolItem = ({
  tool,
  onResolveApproval,
}: {
  tool: ToolCallType;
  onResolveApproval?: (approvalId: string, approved: boolean) => void;
}) => {
  const [isOpen, setIsOpen] = useState(tool.status === "awaiting-approval");
  const Icon = TOOL_ICONS[tool.name] || Terminal;

  useEffect(() => {
    if (tool.status === "awaiting-approval") {
      setIsOpen(true);
    }
  }, [tool.status]);

  const getStatusIcon = () => {
    switch (tool.status) {
      case "output-available":
        return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />;
      case "output-error":
        return <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />;
      case "awaiting-approval":
        return <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0 animate-pulse" />;
      default:
        return (
          <div className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
          </div>
        );
    }
  };

  const getSubtitle = () => {
    if (tool.name === "runCommand") {
      const cmd = String(tool.parameters.command || "");
      const args = Array.isArray(tool.parameters.args) ? tool.parameters.args.join(" ") : "";
      return `$ ${cmd} ${args}`;
    }
    return String(tool.parameters.path || tool.parameters.pattern || "Command invocation");
  };

  const renderTerminalOutput = () => {
    try {
      const parsed = JSON.parse(tool.result || "");
      if (parsed && (typeof parsed.stdout === "string" || typeof parsed.stderr === "string")) {
        const hasStdout = parsed.stdout && parsed.stdout.trim().length > 0;
        const hasStderr = parsed.stderr && parsed.stderr.trim().length > 0;

        return (
          <div className="flex flex-col gap-2 mt-1">
            {hasStdout && (
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                  stdout
                </span>
                <pre className="font-mono text-[10px] p-2.5 rounded-lg bg-[#0e0e10] border border-white/[0.03] text-neutral-200 overflow-x-auto whitespace-pre-wrap max-h-60 leading-relaxed">
                  {parsed.stdout}
                </pre>
              </div>
            )}
            {hasStderr && (
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider">
                  stderr
                </span>
                <pre className="font-mono text-[10px] p-2.5 rounded-lg bg-rose-950/10 border border-rose-500/10 text-rose-300 overflow-x-auto whitespace-pre-wrap max-h-40 leading-relaxed">
                  {parsed.stderr}
                </pre>
              </div>
            )}
            {parsed.exit_code !== undefined && parsed.exit_code !== null && (
              <div className="text-[10px] text-neutral-500 mt-1 flex items-center gap-2">
                <span>
                  Exit code:{" "}
                  <code
                    className={
                      parsed.exit_code === 0
                        ? "text-emerald-400 font-bold"
                        : "text-rose-400 font-bold"
                    }
                  >
                    {parsed.exit_code}
                  </code>
                </span>
                {parsed.duration_ms !== undefined && (
                  <span>• Duration: {parsed.duration_ms}ms</span>
                )}
              </div>
            )}
          </div>
        );
      }
    } catch (_) {
      // Not JSON or doesn't match shape, fallback to standard render
    }
    return null;
  };

  const hasTerminalOutput = () => {
    try {
      const parsed = JSON.parse(tool.result || "");
      return parsed && (typeof parsed.stdout === "string" || typeof parsed.stderr === "string");
    } catch (_) {
      return false;
    }
  };

  return (
    <div className="border border-border/30 rounded-xl bg-neutral-900/30 overflow-hidden backdrop-blur-sm">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 hover:bg-neutral-900/60 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-neutral-950/60 border border-white/[0.04]">
            <Icon className="h-3.5 w-3.5 text-neutral-400" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-mono text-xs font-semibold text-white truncate">{tool.name}</span>
            <span className="text-[10px] text-neutral-500 truncate font-mono">{getSubtitle()}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {getStatusIcon()}
          {isOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
          )}
        </div>
      </button>

      {/* Details */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-1 border-t border-border/10 flex flex-col gap-2 bg-neutral-950/20">
              {/* Approval Box */}
              {tool.status === "awaiting-approval" && onResolveApproval && tool.approvalId && (
                <div className="flex flex-col gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 my-1">
                  <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
                    Approval Required
                  </span>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    This command requires your explicit authorization before running.
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      onClick={() => onResolveApproval(tool.approvalId!, true)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-900/10 transition-colors"
                    >
                      <Play className="h-3 w-3" />
                      Run Command
                    </button>
                    <button
                      onClick={() => onResolveApproval(tool.approvalId!, false)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer border border-white/[0.04] transition-colors"
                    >
                      <XCircle className="h-3 w-3" />
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {/* Parameters */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                  Parameters
                </span>
                <pre className="font-mono text-[10px] p-2 rounded-lg bg-neutral-950/80 border border-white/[0.03] text-neutral-300 overflow-x-auto whitespace-pre-wrap max-h-40">
                  {JSON.stringify(tool.parameters, null, 2)}
                </pre>
              </div>

              {/* Terminal Output or standard result */}
              {tool.result && hasTerminalOutput() ? (
                renderTerminalOutput()
              ) : tool.result ? (
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                    Result
                  </span>
                  <pre className="font-mono text-[10px] p-2 rounded-lg bg-neutral-950/80 border border-white/[0.03] text-neutral-200 overflow-x-auto whitespace-pre-wrap max-h-40">
                    {tool.result}
                  </pre>
                </div>
              ) : null}

              {/* Error */}
              {tool.error && (
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider">
                    Error
                  </span>
                  <pre className="font-mono text-[10px] p-2 rounded-lg bg-rose-950/20 border border-rose-500/20 text-rose-300 overflow-x-auto whitespace-pre-wrap max-h-40">
                    {tool.error}
                  </pre>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const AgentToolsView = ({
  tools,
  onResolveApproval,
}: {
  tools?: ToolCallType[];
  onResolveApproval?: (approvalId: string, approved: boolean) => void;
}) => {
  if (!tools || tools.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 pt-3.5 mt-3.5 border-t border-white/[0.04] max-w-2xl">
      <div className="flex items-center gap-1.5 px-1 select-none">
        <Play className="h-3 w-3 text-neutral-500" />
        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
          Tool executions ({tools.length})
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {tools.map((t, idx) => (
          <ToolItem key={`${t.name}-${idx}`} tool={t} onResolveApproval={onResolveApproval} />
        ))}
      </div>
    </div>
  );
};
