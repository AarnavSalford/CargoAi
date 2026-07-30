import { useEffect, useState } from "react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { useLiveQuery } from "@tanstack/react-db";
import { projectCollection } from "@/store/projects.store";
import { chatsCollection, useChatStore } from "@/store/chats.store";
import { useProjectStore } from "@/store/project.store";
import { Folder, MessageSquare, Plus } from "lucide-react";

export function CommandMenu() {
  const [open, setOpen] = useState(false);

  const { data: projects = [] } = useLiveQuery((q) => q.from({ projects: projectCollection }));
  const { data: chats = [] } = useLiveQuery((q) => q.from({ chats: chatsCollection }));

  const setSelectedProjectId = useProjectStore((state) => state.setSelectedProjectId);
  const setSelectedChatId = useChatStore((state) => state.setSelectedChatId);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    const handleOpenSearch = () => setOpen(true);
    window.addEventListener("open-search-palette", handleOpenSearch);
    return () => window.removeEventListener("open-search-palette", handleOpenSearch);
  }, []);

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    const projChats = chats.filter((c) => c.projectId === projectId);
    if (projChats.length > 0) {
      setSelectedChatId(projChats[0].id);
    } else {
      setSelectedChatId(null);
    }
    setOpen(false);
  };

  const handleSelectChat = (chatId: string, projectId: string) => {
    setSelectedProjectId(projectId);
    setSelectedChatId(chatId);
    setOpen(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList className="bg-[#0e0e11] border-t border-border/10 text-neutral-200">
        <CommandEmpty>No results found.</CommandEmpty>

        {projects.length > 0 && (
          <CommandGroup heading="Projects">
            {projects.map((project) => (
              <CommandItem
                key={project.id}
                onSelect={() => handleSelectProject(project.id)}
                className="cursor-pointer"
              >
                <Folder className="mr-2 h-4 w-4 text-neutral-400" />
                <span>{project.name}</span>
                <span className="ml-auto text-[10px] text-neutral-500 truncate max-w-[150px]">
                  {project.directory}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {chats.length > 0 && (
          <CommandGroup heading="Chats">
            {chats.map((chat) => {
              const project = projects.find((p) => p.id === chat.projectId);
              return (
                <CommandItem
                  key={chat.id}
                  onSelect={() => handleSelectChat(chat.id, chat.projectId)}
                  className="cursor-pointer"
                >
                  <MessageSquare className="mr-2 h-4 w-4 text-neutral-400" />
                  <span>{chat.title}</span>
                  {project && (
                    <span className="ml-auto text-[10px] bg-neutral-900 border border-border/20 px-1.5 py-0.5 rounded text-neutral-400">
                      {project.name}
                    </span>
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        <CommandGroup heading="Quick Actions">
          <CommandItem
            onSelect={() => {
              setOpen(false);
              const event = new CustomEvent("import-new-project");
              window.dispatchEvent(event);
            }}
            className="cursor-pointer"
          >
            <Plus className="mr-2 h-4 w-4 text-neutral-400" />
            <span>Import New Project Directory...</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
