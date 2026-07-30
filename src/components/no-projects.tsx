import { projectCollection, type Project } from "@/store/projects.store";
import { open } from "@tauri-apps/plugin-dialog";
import crypto from "isomorphic-webcrypto";
import { useProjectStore } from "@/store/project.store";
import { useLiveQuery } from "@tanstack/react-db";
import { motion, AnimatePresence } from "motion/react";
import { FolderOpen, Plus, ArrowRight, Trash2, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useCallback } from "react";

import { chatsCollection, useChatStore } from "@/store/chats.store";

// ── Helpers ─────────────────────────────────────────────────────────
function extractFolderName(dir: string): string {
  return (
    dir
      .replace(/[\\/]+$/g, "")
      .split(/[\\/]/)
      .pop() || dir
  );
}

function shortenPath(dir: string, maxLen = 45): string {
  if (dir.length <= maxLen) return dir;
  const parts = dir.split(/[\\/]/);
  if (parts.length <= 3) return dir;
  return `${parts[0]}${dir.includes("\\") ? "\\" : "…\\"}${dir.includes("\\") ? "\\" : "/"}${parts.slice(-2).join(dir.includes("\\") ? "\\" : "/")}`;
}

// ── Animated background dots ────────────────────────────────────────
function DotGrid() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.03]">
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dot-grid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dot-grid)" />
      </svg>
    </div>
  );
}

// ── Gradient orb for ambient lighting ───────────────────────────────
function AmbientOrb({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none absolute rounded-full blur-[120px] opacity-20", className)}
    />
  );
}

// ── Single project card ─────────────────────────────────────────────
interface ProjectCardProps {
  project: Project;
  index: number;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}

function ProjectCard({ project, index, onSelect, onRemove }: ProjectCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      transition={{
        duration: 0.35,
        delay: index * 0.06,
        ease: [0.16, 1, 0.3, 1],
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onSelect(project.id)}
      className={cn(
        "group relative flex items-center gap-3 w-full rounded-xl px-4 py-3.5",
        "bg-white/[0.03] border border-white/[0.06]",
        "hover:bg-white/[0.06] hover:border-white/[0.12]",
        "transition-all duration-300 ease-out cursor-pointer text-left",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          "bg-gradient-to-br from-white/[0.08] to-white/[0.02] border border-white/[0.06]",
          "transition-all duration-300",
          hovered && "from-primary/20 to-primary/5 border-primary/20",
        )}
      >
        <FolderOpen
          className={cn(
            "h-4 w-4 text-muted-foreground transition-colors duration-300",
            hovered && "text-primary",
          )}
        />
      </div>

      {/* Text */}
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-[13px] font-medium text-foreground truncate">{project.name}</span>
        <span className="text-[11px] text-muted-foreground/60 truncate mt-0.5 font-mono">
          {shortenPath(project.directory)}
        </span>
      </div>

      {/* Arrow + Remove */}
      <div className="flex items-center gap-1 shrink-0">
        <motion.div
          initial={false}
          animate={{ opacity: hovered ? 1 : 0, x: hovered ? 0 : -4 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(project.id);
          }}
          className="p-1 rounded-md hover:bg-destructive/10 text-muted-foreground/40 hover:text-destructive transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </motion.div>
        <motion.div
          initial={false}
          animate={{ opacity: hovered ? 1 : 0, x: hovered ? 0 : -4 }}
          transition={{ duration: 0.2, delay: 0.03 }}
        >
          <ArrowRight className="h-4 w-4 text-muted-foreground/50" />
        </motion.div>
      </div>
    </motion.button>
  );
}

// ── Import button ───────────────────────────────────────────────────
interface ImportButtonProps {
  onClick: () => void;
}

function ImportButton({ onClick }: ImportButtonProps) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-center gap-2 w-full rounded-xl px-4 py-3.5",
        "bg-gradient-to-r from-primary/10 via-primary/5 to-transparent",
        "border border-dashed border-primary/20",
        "hover:border-primary/40 hover:from-primary/15 hover:via-primary/8",
        "transition-all duration-300 ease-out cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
      )}
    >
      <div
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-lg",
          "bg-primary/10 border border-primary/15",
          "group-hover:bg-primary/20 group-hover:border-primary/25",
          "transition-all duration-300",
        )}
      >
        <Plus className="h-3.5 w-3.5 text-primary/70 group-hover:text-primary transition-colors" />
      </div>
      <span className="text-[13px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">
        Import Directory
      </span>
    </motion.button>
  );
}

// ── Main component ──────────────────────────────────────────────────
export const NoProjectSelected = () => {
  const setSelectedProjectId = useProjectStore((state) => state.setSelectedProjectId);
  const setSelectedChatId = useChatStore((state) => state.setSelectedChatId);

  const { data: projects } = useLiveQuery((q) => q.from({ projects: projectCollection }));

  const { data: chats = [] } = useLiveQuery((q) => q.from({ chats: chatsCollection }));

  const handleImport = useCallback(async () => {
    const folder = await open({ directory: true });
    if (!folder) return;
    const trimmed = String(folder).replace(/[\\/]+$/g, "");
    const name = extractFolderName(trimmed);
    const projectId = crypto.randomUUID();
    projectCollection.insert({ id: projectId, name, directory: folder });

    const chatId = crypto.randomUUID();
    chatsCollection.insert({
      id: chatId,
      title: "New Chat",
      projectId,
      messages: [],
    });

    setSelectedProjectId(projectId);
    setSelectedChatId(chatId);
  }, [setSelectedProjectId, setSelectedChatId]);

  const handleSelect = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      const projectChats = chats.filter((c) => c.projectId === projectId);
      if (projectChats.length > 0) {
        setSelectedChatId(projectChats[0].id);
      } else {
        const chatId = crypto.randomUUID();
        chatsCollection.insert({
          id: chatId,
          title: "New Chat",
          projectId,
          messages: [],
        });
        setSelectedChatId(chatId);
      }
    },
    [setSelectedProjectId, setSelectedChatId, chats],
  );

  const handleRemove = useCallback(
    (id: string) => {
      projectCollection.delete(id);
      const projectChats = chats.filter((c) => c.projectId === id);
      for (const chat of projectChats) {
        chatsCollection.delete(chat.id);
      }
    },
    [chats],
  );

  const hasProjects = projects.length > 0;

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center p-6 select-none overflow-hidden">
      {/* Ambient background */}
      <DotGrid />
      <AmbientOrb className="h-[500px] w-[500px] -top-40 -right-40 bg-primary/30" />
      <AmbientOrb className="h-[400px] w-[400px] -bottom-32 -left-32 bg-violet-500/20" />

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center max-w-md w-full"
      >
        {/* Logo / brand mark */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-2xl mb-5",
            "bg-gradient-to-br from-white/[0.08] to-white/[0.02]",
            "border border-white/[0.08]",
            "shadow-[0_0_40px_-8px] shadow-primary/15",
          )}
        >
          <Cpu className="h-6 w-6 text-primary/80" />
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="text-xl font-semibold text-foreground tracking-tight text-center"
        >
          CargoAI Workspace
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="text-[13px] text-muted-foreground/70 mt-1.5 text-center"
        >
          {hasProjects
            ? "Open a project to start working, or import a new one."
            : "Get started by importing your first project directory."}
        </motion.p>

        {/* Existing projects */}
        {hasProjects && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="w-full mt-7 space-y-1.5"
          >
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground/50 font-medium">
                Recent Projects
              </span>
              <span className="text-[11px] text-muted-foreground/40 tabular-nums">
                {projects.length}
              </span>
            </div>

            <div className="space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
              <AnimatePresence mode="popLayout">
                {projects.map((project, i) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    index={i}
                    onSelect={handleSelect}
                    onRemove={handleRemove}
                  />
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Import button */}
        <div className={cn("w-full", hasProjects ? "mt-3" : "mt-8")}>
          <ImportButton onClick={handleImport} />
        </div>

        {/* Subtle hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="text-[11px] text-muted-foreground/30 mt-4 text-center"
        >
          Or select a project from the sidebar
        </motion.p>
      </motion.div>
    </div>
  );
};
