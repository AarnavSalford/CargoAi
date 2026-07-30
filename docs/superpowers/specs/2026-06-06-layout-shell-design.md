# Codex Dark-Mode Layout Shell Spec

## Purpose

This document specifies the UX and UI requirements for rewriting the layout shell of the Cargo AI desktop client. The design matches the light/dark aesthetics of the Codex Desktop app, adapted specifically for a high-contrast dark mode.

## Strategic Context

- **Register**: `product`
- **Strategic Direction**: [PRODUCT.md](file:///E:/Projects/cargo-ai/PRODUCT.md)
- **Visual Baseline**: [DESIGN.md](file:///E:/Projects/cargo-ai/DESIGN.md)

---

## 1. Visual System

### 1.1 Typography

- **Primary Font**: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` for all UI controls, sidebars, headers, buttons, inputs, and descriptions.
- **Code/Technical Font**: `JetBrains Mono, Geist Mono, monospace` (applied selectively to code blocks, file lists, diff markers, terminal logs, and system metrics).

### 1.2 Color Palette (Dark Mode)

- **Canvas Background (Center Pane)**: `#09090b` (Deep Carbon)
- **Panel Background (Sidebars)**: `#0f0f11` (Charcoal Carbon)
- **Borders & Dividers**: `#1f1f23` (Dark Zinc)
- **Text Primary (White)**: `#fafafa`
- **Text Muted (Gray)**: `#71717a`
- **Primary Accent**: `#ffffff` (background for solid buttons) with `#000000` text.
- **Secondary Accent**: `#3b82f6` (Cobalt Blue) for link actions, positive statuses, and indicator elements.
- **User Bubble**: `#18181b` background, right-aligned, text white.
- **Agent Message**: Direct rendering on `#09090b` canvas without a bubble container.

---

## 2. Layout Structure (Three-Panel)

The application shell uses a full-screen grid layout split horizontally into three main panes:

```
+------------------+-------------------------------------------------+------------------+
|                  | Header: Workspace / Chat Title          [Btns]  |                  |
|                  |-------------------------------------------------|                  |
|                  |                                                 |                  |
|                  |                                                 |                  |
| Left Sidebar     | Chat Feed Area                                  | Right Sidebar    |
| (Directories     |                                                 | (Git Changes /   |
|  & Chats)        |                                                 |  Daemon Logs)    |
|                  |                                                 |                  |
|                  |          +----------------------------+         |                  |
|                  |          | Floating Input Card        |         |                  |
|                  |          +----------------------------+         |                  |
+------------------+-------------------------------------------------+------------------+
```

### 2.1 Left Sidebar (Width: `260px`, Collapsible)

- **Header**: Logo (Cpu icon in blue) + "Cargo AI".
- **Global Actions**:
  - "New thread" button (outline style with `MessageSquarePlus` icon).
  - "Import workspace" button (ghost style with `FolderPlus` icon).
- **Directory Folders (Workspaces)**:
  - Rendered as collapsible folder items. Clicking folder toggles expand/collapse state.
  - Active workspace folder name has highlighted text.
  - Under each folder, an indented list of chat sessions belonging to that directory.
  - Active chat has a solid dark gray background highlight (`#18181b`).
- **Footer**: Profile status block ("Daemon active").

### 2.2 Center Pane (Flexible, `flex-1`)

- **Header Toolbar**:
  - Left side: Active workspace folder name + chat title path.
  - Right side: Play/Run button, "Open" dropdown, "Commit" button (triggers right sidebar toggle).
- **Chat Feed**:
  - Messages rendered chronologically.
  - User message: Pill-shaped container on the right side.
  - Agent message: Raw markdown text on the left, with syntax-highlighted code blocks, copy buttons, and file modification icons.
- **Floating Input Card**:
  - Centered at the bottom with a max width of `3xl`.
  - White border shadow, rounded corner structure.
  - Inside: Textarea + bottom row of tool buttons (settings, mic, send icon).

### 2.3 Right Sidebar (Width: `300px`, Collapsible)

- **Header**: Tab triggers for "Changes" and "Logs".
- **Changes Tab**:
  - List of modified workspace files (Git status style: green `A` for added, orange `M` for modified, red `D` for deleted).
  - Individual checkboxes for staging/unstaging files.
  - Commit message text input + solid "Commit" button at the bottom.
- **Logs Tab**: Scrollable monospace feed of daemon logs and test activity events.

---

## 3. Motion & Transitions

- **Panel Collapsing**: Left and right sidebars slide smoothly in/out with `transform` and `transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1)`.
- **Button Springs**: Button hover scales up slightly (`scale-102`), active state scales down (`scale-98`) with `100ms` exit.
- **Message Entrance**: New messages slide up (+6px) and fade in over `200ms`.
- **Reduced Motion**: Fallback to instant transitions and opacity fades under `@media (prefers-reduced-motion: reduce)`.
