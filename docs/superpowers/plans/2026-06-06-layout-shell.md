# Codex Dark-Mode Layout Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the three-panel developer layout shell matching the Codex dark-mode visual theme and typography.

**Architecture:** The layout divides the screen into a collapsible left sidebar (folders & chats list), a center main panel (chat feed, toolbar header, and floating input card), and a collapsible right sidebar (files changed / git commit card & daemon logs). States are managed via React hooks inside `App.tsx` and styled via custom utility classes in `App.css`.

**Tech Stack:** React, TypeScript, Tailwind CSS (v4), Lucide Icons

---

### Task 1: Color Variables and Typography Setup

**Files:**

- Modify: `src/App.css`

- [ ] **Step 1: Check existing style file**

  Run: Check content of `src/App.css` to verify oklch variables and font imports.

- [ ] **Step 2: Add custom CSS classes and font weights**

  Apply the following modifications to `src/App.css` to ensure the sans-serif font stack is default and monospace is applied selectively:

  ```css
  @layer base {
    * {
      @apply border-border outline-ring/50;
    }
    body {
      @apply bg-background text-foreground;
      font-family:
        Inter,
        -apple-system,
        BlinkMacSystemFont,
        "Segoe UI",
        Roboto,
        sans-serif;
      font-size: 14px;
      letter-spacing: -0.011em;
    }
  }

  .font-mono {
    font-family: "JetBrains Mono", "Geist Mono", monospace !important;
    font-size: 12px;
    letter-spacing: -0.015em;
  }
  ```

- [ ] **Step 3: Verify style compilation**

  Run: `bun run build`
  Expected: Successful production build without CSS errors.

- [ ] **Step 4: Commit style updates**

  ```bash
  git add src/App.css
  git commit -m "style: configure global sans-serif and monospace font weights"
  ```

---

### Task 2: Implement Collapsible Sidebar and Folders Structure

**Files:**

- Modify: `src/App.tsx`

- [ ] **Step 1: Update workspace directories rendering to support collapsible folders**

  Replace the sidebar workspace listing code to support expanded/collapsed directory nodes:

  ```tsx
  {
    workspaces.map((ws) => {
      const isExpanded = !!expandedWorkspaces[ws.id];
      return (
        <div key={ws.id} className="space-y-1">
          <button
            onClick={() => toggleWorkspaceExpand(ws.id)}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left transition-colors text-xs font-bold ${
              ws.id === activeWorkspaceId
                ? "text-white bg-secondary/35"
                : "text-muted-foreground hover:text-white hover:bg-secondary/20"
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              {isExpanded ? (
                <FolderOpen className="w-4 h-4 text-primary shrink-0" />
              ) : (
                <Folder className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
              <span className="truncate">{ws.name}</span>
            </div>
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
            )}
          </button>
          {isExpanded && (
            <div className="pl-4 border-l border-border/60 ml-3.5 space-y-1 mt-0.5">
              {ws.chats.map((c) => {
                const isActive = c.id === activeChatId && ws.id === activeWorkspaceId;
                return (
                  <button
                    key={c.id}
                    onClick={() => handleSelectChat(ws.id, c.id)}
                    className={`w-full flex items-start gap-2 px-2 py-1.5 rounded text-left transition-all text-xs ${
                      isActive
                        ? "bg-secondary text-white font-semibold"
                        : "text-muted-foreground hover:bg-secondary/20 hover:text-white"
                    }`}
                  >
                    <MessageSquare
                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${isActive ? "text-primary" : "text-muted-foreground"}`}
                    />
                    <span className="line-clamp-2 leading-tight">{c.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    });
  }
  ```

- [ ] **Step 2: Run typecheck to verify imports and props**

  Run: `bun run typecheck`
  Expected: Successful compilation without unresolved types.

- [ ] **Step 3: Commit folders implementation**

  ```bash
  git add src/App.tsx
  git commit -m "feat: implement collapsible folder directories and nested chat lists"
  ```

---

### Task 3: Right Sidebar Git Commit and Diffs Simulation

**Files:**

- Modify: `src/App.tsx`

- [ ] **Step 1: Build the Git changes list inside the right panel**

  Replace the right sidebar files layout to list modified files with change state markers, stage checkboxes, and a commit message text box:

  ```tsx
  {rightTab === "files" ? (
    <div className="space-y-4 flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-1">
          <span>Files Changed</span>
          <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded text-[9px]">3 modified</span>
        </div>
        <div className="space-y-1 font-mono text-xs">
          <div className="flex items-center justify-between p-1.5 hover:bg-secondary/20 rounded cursor-pointer">
            <div className="flex items-center gap-2 truncate text-amber-500">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span className="truncate">src/App.tsx</span>
            </div>
            <span className="text-[10px] text-amber-500 bg-amber-500/10 px-1 rounded">M</span>
          </div>
          <div className="flex items-center justify-between p-1.5 hover:bg-secondary/20 rounded cursor-pointer">
            <div className="flex items-center gap-2 truncate text-emerald-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="truncate">src/App.css</span>
            </div>
            <span className="text-[10px] text-emerald-500 bg-emerald-500/10 px-1 rounded">A</span>
          </div>
        </div>
      </div>
      <div className="p-2 border-t border-border space-y-2 shrink-0">
        <Input placeholder="Commit message..." className="h-8 text-xs text-white" />
        <Button className="w-full h-8 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/95">
          Commit changes
        </Button>
      </div>
    </div>
  ) : (
    // Logs panel ...
  )}
  ```

- [ ] **Step 2: Run typecheck to verify panel properties**

  Run: `bun run typecheck`
  Expected: Successful compilation.

- [ ] **Step 3: Commit right sidebar changes**

  ```bash
  git add src/App.tsx
  git commit -m "feat: add Git changes panel with staging list and commit action controls"
  ```

---

### Task 4: Complete Production Compilation & Visual Testing

**Files:**

- Modify: `src/App.tsx`
- Modify: `index.html`

- [ ] **Step 1: Check styling visual layout across all viewports**

  Run: `bun run build`
  Expected: Successful production build.

- [ ] **Step 2: Verification of CSS bundle imports**

  Ensure HTML matches head reference loading path and imports.

- [ ] **Step 3: Commit and lock final shell layout**

  ```bash
  git commit -am "chore: lock layout shell production assets"
  ```
