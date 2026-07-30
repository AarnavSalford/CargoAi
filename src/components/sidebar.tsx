import {
  Cpu,
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  ListFilter,
  FolderOpen,
  Trash2,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarRail,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useLiveQuery } from "@tanstack/react-db";
import { Project, projectCollection } from "@/store/projects.store";
import { useProjectStore } from "@/store/project.store";
import { SettingsSheetTrigger } from "@/components/settings-sheet";
import { chatsCollection, useChatStore } from "@/store/chats.store";
import type { Chat } from "@/store/chats.store";
import { useEffect } from "react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { openPath } from "@tauri-apps/plugin-opener";
import crypto from "isomorphic-webcrypto";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

export function LeftSidebar() {
  const { data: items = [] } = useLiveQuery((q) => q.from({ projects: projectCollection }));
  const { data: chats = [] } = useLiveQuery((q) => q.from({ chats: chatsCollection }));
  const selectedProjectId = useProjectStore((state) => state.selectedProjectId);
  const setSelectedProjectId = useProjectStore((state) => state.setSelectedProjectId);
  const selectedChatId = useChatStore((state) => state.selectedChatId);
  const setSelectedChatId = useChatStore((state) => state.setSelectedChatId);

  const handleClick = (item: Project) => {
    setSelectedProjectId(item.id);
    const projectChats = chats.filter((c) => c.projectId === item.id);
    if (projectChats.length > 0) {
      setSelectedChatId(projectChats[0].id);
    } else {
      const chatId = crypto.randomUUID();
      chatsCollection.insert({
        id: chatId,
        title: "New Chat",
        projectId: item.id,
        messages: [],
      });
      setSelectedChatId(chatId);
    }
  };

  const handleCreateChat = (projectId: string) => {
    const chatId = crypto.randomUUID();
    chatsCollection.insert({
      id: chatId,
      title: "New Chat",
      projectId,
      messages: [],
    });
    setSelectedProjectId(projectId);
    setSelectedChatId(chatId);
  };

  const handleOpenInExplorer = async (path: string) => {
    try {
      await openPath(path);
      toast.success("Opened directory in explorer");
    } catch (err) {
      toast.error("Failed to open directory: " + String(err));
    }
  };

  const handleCopyPath = (path: string) => {
    navigator.clipboard.writeText(path);
    toast.success("Path copied to clipboard");
  };

  const handleCopyChatTitle = (title: string) => {
    navigator.clipboard.writeText(title);
    toast.success("Title copied to clipboard");
  };

  const handleDeleteProject = (projectId: string) => {
    projectCollection.delete(projectId);
    const projectChats = chats.filter((c) => c.projectId === projectId);
    for (const chat of projectChats) {
      chatsCollection.delete(chat.id);
    }
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
      setSelectedChatId(null);
    }
    toast.success("Project deleted successfully");
  };

  const handleDeleteChat = (chatId: string, projectId: string) => {
    chatsCollection.delete(chatId);
    if (selectedChatId === chatId) {
      const remainingChats = chats.filter((c) => c.projectId === projectId && c.id !== chatId);
      if (remainingChats.length > 0) {
        setSelectedChatId(remainingChats[0].id);
      } else {
        setSelectedChatId(null);
      }
    }
    toast.success("Chat deleted successfully");
  };

  const handleExportChat = (chat: Chat) => {
    const markdownContent =
      `# Chat: ${chat.title}\n\n` +
      chat.messages
        .map((m) => {
          const role = m.from === "user" ? "User" : "Assistant";
          const content = m.versions.map((v) => v.content).join("\n---\n");
          return `### ${role}\n\n${content}\n`;
        })
        .join("\n");

    const blob = new Blob([markdownContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${chat.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_chat.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Chat exported successfully!");
  };

  const handleImportProject = async () => {
    const folder = await openDialog({ directory: true });
    if (!folder) return;
    const trimmed = String(folder).replace(/[\\/]+$/g, "");
    const name = trimmed.split(/[\\/]/).pop() || trimmed;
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
  };

  useEffect(() => {
    const handleImportEvent = () => {
      handleImportProject();
    };
    window.addEventListener("import-new-project", handleImportEvent);
    return () => window.removeEventListener("import-new-project", handleImportEvent);
  }, [handleImportProject]);

  const getProjectStatus = (projectName: string) => {
    const name = projectName.toLowerCase();
    if (name.includes("lawn") || name.includes("green") || name.includes("garden")) {
      return {
        status: "Working",
        color: "text-blue-400",
        time: "just now",
        desc: "Evaluate faster responses",
      };
    }
    if (name.includes("chat") || name.includes("ai") || name.includes("cargo")) {
      return {
        status: "Completed",
        color: "text-emerald-400",
        time: "1m ago",
        desc: "App praise feedback loop",
      };
    }
    return null;
  };

  return (
    <Sidebar className="border-r border-border/30 bg-[#09090b]">
      <SidebarHeader
        className="h-14 px-4 flex flex-row items-center justify-between border-b border-border/20 cursor-pointer select-none"
        onClick={() => {
          setSelectedProjectId(null);
          setSelectedChatId(null);
        }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-[#252528] text-white flex items-center justify-center shrink-0 border border-white/5">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold tracking-tight text-sm text-white truncate">CargoAI</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="flex-grow flex flex-col min-h-0 bg-[#09090b] pt-3">
        <div className="px-3 mb-3">
          <div
            onClick={() => {
              const event = new CustomEvent("open-search-palette");
              window.dispatchEvent(event);
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#131315] border border-border/30 text-[11px] text-neutral-400 cursor-pointer select-none hover:text-white transition-colors"
          >
            <Search className="w-3.5 h-3.5 text-neutral-500" />
            <span className="flex-1">Search</span>
            <kbd className="px-1.5 py-0.5 rounded bg-neutral-900 border border-border/50 text-[9px] font-semibold text-neutral-500">
              ⌘K
            </kbd>
          </div>
        </div>

        <SidebarGroup className="flex-grow">
          <div className="flex items-center justify-between px-3 mb-2">
            <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 px-0">
              Projects
            </SidebarGroupLabel>
            <div className="flex items-center gap-2 text-neutral-500">
              <ListFilter className="w-3.5 h-3.5 hover:text-white cursor-pointer transition-colors" />
              <Plus
                onClick={handleImportProject}
                className="w-3.5 h-3.5 hover:text-white cursor-pointer transition-colors"
              />
            </div>
          </div>

          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {items.map((item) => {
                const isSelected = selectedProjectId === item.id;
                const statusInfo = getProjectStatus(item.name);
                const projectChats = chats.filter((c) => c.projectId === item.id);

                return (
                  <SidebarMenuItem key={item.id}>
                    <ContextMenu>
                      <ContextMenuTrigger asChild>
                        <SidebarMenuButton
                          isActive={isSelected}
                          onClick={() => handleClick(item)}
                          className={`h-auto py-2.5 px-3 rounded-md transition-colors ${
                            isSelected
                              ? "bg-[#131315] text-white border border-border/30"
                              : "text-neutral-400 hover:text-white hover:bg-neutral-900/40"
                          }`}
                        >
                          <div className="flex items-start gap-2.5 w-full min-w-0">
                            {isSelected ? (
                              <ChevronDown className="w-3.5 h-3.5 mt-0.5 shrink-0 text-neutral-400" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-neutral-400" />
                            )}
                            <FolderOpen className="w-3.5 h-3.5 mt-0.5 shrink-0 text-blue-400/80" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between w-full group/proj">
                                <span className="truncate text-xs font-semibold text-white">
                                  {item.name}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <Plus
                                    className="w-3 h-3 text-neutral-500 hover:text-white cursor-pointer transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCreateChat(item.id);
                                    }}
                                  />
                                  {!isSelected && statusInfo && (
                                    <span className="text-[10px] text-neutral-500 shrink-0">
                                      {statusInfo.time}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {!isSelected && statusInfo && (
                                <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                                  <span
                                    className={`inline-block w-1.5 h-1.5 rounded-full bg-current ${statusInfo.color}`}
                                  />
                                  <span className="font-medium text-neutral-400 truncate">
                                    {statusInfo.status}
                                  </span>
                                  <span className="text-neutral-500 truncate">
                                    {statusInfo.desc}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </SidebarMenuButton>
                      </ContextMenuTrigger>
                      <ContextMenuContent className="w-56 bg-[#0c0c0e] border border-border/40 text-neutral-200">
                        <ContextMenuItem
                          onClick={() => handleCreateChat(item.id)}
                          className="cursor-pointer"
                        >
                          <Plus className="mr-2 h-3.5 w-3.5 text-neutral-400" />
                          <span>New Chat</span>
                        </ContextMenuItem>
                        <ContextMenuSeparator className="bg-border/30" />
                        <ContextMenuItem
                          onClick={() => handleOpenInExplorer(item.directory)}
                          className="cursor-pointer"
                        >
                          <FolderOpen className="mr-2 h-3.5 w-3.5 text-neutral-400" />
                          <span>Open in Explorer</span>
                        </ContextMenuItem>
                        <ContextMenuItem
                          onClick={() => handleCopyPath(item.directory)}
                          className="cursor-pointer"
                        >
                          <span className="mr-2 h-3.5 w-3.5 text-[9px] font-bold border border-neutral-700 rounded flex items-center justify-center select-none text-neutral-400">
                            P
                          </span>
                          <span>Copy Path</span>
                        </ContextMenuItem>
                        <ContextMenuSeparator className="bg-border/30" />
                        <ContextMenuItem
                          variant="destructive"
                          onClick={() => handleDeleteProject(item.id)}
                          className="cursor-pointer text-red-400 focus:bg-red-950/20 focus:text-red-400"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          <span>Delete Project</span>
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>

                    <AnimatePresence initial={false}>
                      {isSelected && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden mt-1 ml-5 border-l border-border/20 pl-2.5 flex flex-col gap-1"
                        >
                          {projectChats.map((chat) => {
                            const isChatActive = selectedChatId === chat.id;
                            return (
                              <ContextMenu key={chat.id}>
                                <ContextMenuTrigger asChild>
                                  <div
                                    onClick={() => setSelectedChatId(chat.id)}
                                    className={`flex items-center justify-between py-1.5 px-2 rounded cursor-pointer text-[11px] transition-colors ${
                                      isChatActive
                                        ? "bg-[#1f1f22] text-white font-semibold"
                                        : "text-neutral-400 hover:text-white hover:bg-neutral-900/20"
                                    }`}
                                  >
                                    <span className="truncate pr-2">{chat.title}</span>
                                  </div>
                                </ContextMenuTrigger>
                                <ContextMenuContent className="w-48 bg-[#0c0c0e] border border-border/40 text-neutral-200">
                                  <ContextMenuItem
                                    onClick={() => handleExportChat(chat)}
                                    className="cursor-pointer"
                                  >
                                    <span>Export Chat (.md)</span>
                                  </ContextMenuItem>
                                  <ContextMenuItem
                                    onClick={() => handleCopyChatTitle(chat.title)}
                                    className="cursor-pointer"
                                  >
                                    <span>Copy Title</span>
                                  </ContextMenuItem>
                                  <ContextMenuSeparator className="bg-border/30" />
                                  <ContextMenuItem
                                    variant="destructive"
                                    onClick={() => handleDeleteChat(chat.id, item.id)}
                                    className="cursor-pointer text-red-400 focus:bg-red-950/20 focus:text-red-400"
                                  >
                                    <Trash2 className="mr-2 h-3.5 w-3.5" />
                                    <span>Delete Chat</span>
                                  </ContextMenuItem>
                                </ContextMenuContent>
                              </ContextMenu>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/20 p-2 bg-[#09090b] flex items-center justify-start">
        <SettingsSheetTrigger />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
