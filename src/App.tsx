import "./App.css";
import { TooltipProvider } from "./components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "./components/ui/sidebar";
import { LeftSidebar } from "./components/sidebar";
import { NoProjectSelected } from "./components/no-projects";
import { useProjectStore } from "./store/project.store";
import { eq, useLiveQuery } from "@tanstack/react-db";
import { projectCollection } from "./store/projects.store";
import ChatScreen from "./components/chat-screen";
import { Titlebar } from "./components/titlebar";
import { chatsCollection, useChatStore } from "./store/chats.store";
import { CommandMenu } from "./components/command-menu";

function App() {
  const selectedProjectId = useProjectStore((state) => state.selectedProjectId);
  const selectedChatId = useChatStore((state) => state.selectedChatId);

  const { data: projects = [] } = useLiveQuery(
    (q) =>
      q
        .from({ projects: projectCollection })
        .where(({ projects }) => eq(projects.id, selectedProjectId ?? "")),
    [selectedProjectId],
  );
  const currentProject = projects[0] || null;

  const { data: activeChats = [] } = useLiveQuery(
    (q) =>
      q.from({ chats: chatsCollection }).where(({ chats }) => eq(chats.id, selectedChatId ?? "")),
    [selectedChatId],
  );
  const activeChat = activeChats[0] || null;

  return (
    <TooltipProvider>
      <SidebarProvider>
        <CommandMenu />
        <div className="flex flex-col h-screen w-screen bg-background text-foreground overflow-hidden text-[13px] selection:bg-primary/20 rounded-[20px] border border-border/30">
          <Titlebar />
          <div className="flex flex-row flex-1 min-h-0 w-full overflow-hidden">
            {/* Shadcn Sidebar */}
            <LeftSidebar />

            {/* Main Content Area */}
            <div className="flex-grow flex flex-col min-h-0 bg-background relative overflow-hidden">
              <header className="h-12 border-b border-border/20 px-4 flex items-center justify-between bg-background shrink-0 select-none">
                <div className="flex items-center gap-3">
                  <SidebarTrigger className="text-neutral-400 hover:text-white" />
                  <div className="w-px h-4 bg-border/40"></div>
                  {currentProject ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">
                        {activeChat ? activeChat.title : "New Chat"}
                      </span>
                      <span className="text-[10px] font-semibold text-neutral-400 bg-[#131315] border border-border/30 px-1.5 py-0.5 rounded">
                        {currentProject.name}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-white">CargoAI</span>
                  )}
                </div>
              </header>

              <div className="flex-1 flex flex-col min-h-0">
                {currentProject ? (
                  // <div className="pt-3 px-6 pb-6">
                  //   <h1 className="text-xl font-semibold text-white tracking-tight">
                  //     {currentProject.name}
                  //   </h1>
                  //   <p className="text-xs text-muted-foreground mt-1.5">
                  //     {currentProject.directory}
                  //   </p>
                  // </div>
                  <ChatScreen />
                ) : (
                  <NoProjectSelected />
                )}
              </div>
            </div>
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}

export default App;
