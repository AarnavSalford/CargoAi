import { useEffect, useState } from "react";
import { Minus, Square, Copy, X, Cpu } from "lucide-react";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";

export function Titlebar() {
  const [isTauri, setIsTauri] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const checkTauri = typeof window !== "undefined" && !!(window as any).__TAURI_INTERNALS__;
    setIsTauri(checkTauri);

    if (checkTauri) {
      const win = getCurrentWebviewWindow();
      win.isMaximized().then(setIsMaximized).catch(console.error);

      const unlistenMax = win.listen("tauri://maximize", () => {
        setIsMaximized(true);
      });
      const unlistenUnmax = win.listen("tauri://unmaximize", () => {
        setIsMaximized(false);
      });

      return () => {
        unlistenMax.then((f) => f());
        unlistenUnmax.then((f) => f());
      };
    }
  }, []);

  const handleMinimize = async () => {
    if (isTauri) {
      const win = getCurrentWebviewWindow();
      await win.minimize();
    }
  };

  const handleMaximize = async () => {
    if (isTauri) {
      const win = getCurrentWebviewWindow();
      await win.toggleMaximize();
    }
  };

  const handleClose = async () => {
    if (isTauri) {
      const win = getCurrentWebviewWindow();
      await win.close();
    }
  };

  return (
    <div
      data-tauri-drag-region
      className="h-[30px] w-full border-b border-border/20 flex items-center select-none shrink-0"
      onDoubleClick={handleMaximize}
    >
      <div
        data-tauri-drag-region
        className="w-[16rem] bg-[#09090b] border-r border-border/20 flex items-center gap-2 px-3 h-full shrink-0"
      >
        <Cpu className="w-3.5 h-3.5 text-neutral-400" />
        <span className="text-[11px] font-semibold text-neutral-400 tracking-wider uppercase">
          CargoAI
        </span>
      </div>

      <div
        data-tauri-drag-region
        className="flex-1 bg-[#0f0f11] flex items-center justify-between h-full"
      >
        <div data-tauri-drag-region className="flex-1 h-full" />

        <div className="flex items-center h-full shrink-0">
          <button
            onClick={handleMinimize}
            className="w-11 h-full flex items-center justify-center text-neutral-400 hover:bg-neutral-800/80 hover:text-white transition-colors duration-150 cursor-pointer"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleMaximize}
            className="w-11 h-full flex items-center justify-center text-neutral-400 hover:bg-neutral-800/80 hover:text-white transition-colors duration-150 cursor-pointer"
            title={isMaximized ? "Restore" : "Maximize"}
          >
            {isMaximized ? <Copy className="w-3 h-3" /> : <Square className="w-3 h-3" />}
          </button>
          <button
            onClick={handleClose}
            className="w-11 h-full flex items-center justify-center text-neutral-400 hover:bg-red-600 hover:text-white transition-colors duration-150 cursor-pointer"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
