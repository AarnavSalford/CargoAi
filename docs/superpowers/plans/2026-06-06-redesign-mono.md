# Neo-Mono Graphite Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Tauri application interface to use a premium, high-density Neo-Mono Graphite theme, using Framer Motion for folding panels and removing all cyan styling and soft shadows.

**Architecture:** We will replace the Tailwind CSS colors in the theme block and inline custom properties inside `src/App.css` with the OKLCH graphite monochrome colors. Then, we will edit `src/App.tsx` to wrap folding sidebars in `motion.aside` and chat messages in `motion.div` from `framer-motion` to handle snappy spring transitions.

**Tech Stack:** React, Tailwind CSS v4, Framer Motion, Radix UI primitives.

---

### Task 1: Update DESIGN.md specs

**Files:**

- Modify: `DESIGN.md`

- [ ] **Step 1: Rewrite DESIGN.md theme specifications**
      Overwrite `DESIGN.md` to specify the new monochrome palette, typography standards, and Framer Motion spring values.

  ```markdown
  # Design

  ## Register

  product

  ## Visual Theme & Color Palette

  The visual system is anchored on a deep obsidian graphite theme, designed for maximum focus and high information density.

  ### Colors (OKLCH)

  - **Canvas Background**: `oklch(0.08 0 0)` (equivalent to `#090909`)
  - **Card/Surface**: `oklch(0.12 0 0)` (equivalent to `#171717`)
  - **Active/Secondary Surface**: `oklch(0.16 0 0)` (equivalent to `#262626`)
  - **Border**: `oklch(0.20 0 0)` (equivalent to `#2e2e2e`)
  - **Ink Primary (White)**: `oklch(0.98 0 0)` (equivalent to `#fafafa`)
  - **Ink Muted (Gray)**: `oklch(0.55 0 0)` (equivalent to `#737373`)
  - **Accent/Active Fill**: `oklch(0.98 0 0)` background with `oklch(0.08 0 0)` text.

  No gradients or soft drop-shadows are used. Focus is driven solely by solid border rules, active state background fills, and crisp typography.

  ## Typography

  - **UI Chrome (Headers, buttons, sidebars)**: `Inter` (sans-serif stack).
  - **Developer Content (Code blocks, logs, git status)**: `JetBrains Mono` / `Geist Mono` (monospace stack).
  - **Headings**: Semibold sans-serif, letter-spacing `-0.015em`.
  - **Body UI**: `13px` / `14px`, line-height `1.5`.

  ## Motion & Micro-interactions

  - **Spring Physics (Sidebar toggle)**: Left and right panels fold off-screen animating both `width` and `opacity` with a spring configuration: `stiffness: 300, damping: 30`.
  - **Message Slide-Up**: New messages slide up (+8px) and fade in over `150ms` using `cubic-bezier(0.16, 1, 0.3, 1)`.
  - **Tactile Button Press**: Scale down to `0.98` on active click.
  - **Reduced Motion**: Fall back to immediate opacity crossfades.
  ```

---

### Task 2: Redesign CSS Theme in src/App.css

**Files:**

- Modify: `src/App.css`

- [ ] **Step 1: Replace CSS variables in src/App.css**
      Replace color values under `:root` and `.dark` blocks in `src/App.css` with the OKLCH monochrome graphite palette.

  ```css
  :root {
    --radius: 0.375rem; /* Capped at 6px */
    --background: oklch(0.99 0.005 250);
    --foreground: oklch(0.12 0.01 250);
    --card: oklch(0.96 0.005 250);
    --card-foreground: oklch(0.12 0.01 250);
    --popover: oklch(0.96 0.005 250);
    --popover-foreground: oklch(0.12 0.01 250);
    --primary: oklch(0.08 0 0);
    --primary-foreground: oklch(0.98 0 0);
    --secondary: oklch(0.92 0.005 250);
    --secondary-foreground: oklch(0.12 0.01 250);
    --muted: oklch(0.92 0.005 250);
    --muted-foreground: oklch(0.45 0.01 250);
    --accent: oklch(0.9 0.01 250);
    --accent-foreground: oklch(0.12 0.01 250);
    --destructive: oklch(0.6 0.2 25);
    --border: oklch(0.89 0.01 250);
    --input: oklch(0.89 0.01 250);
    --ring: oklch(0.55 0.18 250);
    --sidebar: oklch(0.96 0.005 250);
    --sidebar-foreground: oklch(0.12 0.01 250);
    --sidebar-primary: oklch(0.08 0 0);
    --sidebar-primary-foreground: oklch(0.98 0 0);
    --sidebar-accent: oklch(0.9 0.01 250);
    --sidebar-accent-foreground: oklch(0.12 0.01 250);
    --sidebar-border: oklch(0.89 0.01 250);
    --sidebar-ring: oklch(0.55 0.18 250);
  }

  .dark {
    --background: oklch(0.08 0 0);
    --foreground: oklch(0.98 0 0);
    --card: oklch(0.12 0 0);
    --card-foreground: oklch(0.98 0 0);
    --popover: oklch(0.12 0 0);
    --popover-foreground: oklch(0.98 0 0);
    --primary: oklch(0.98 0 0);
    --primary-foreground: oklch(0.08 0 0);
    --secondary: oklch(0.16 0 0);
    --secondary-foreground: oklch(0.98 0 0);
    --muted: oklch(0.16 0 0);
    --muted-foreground: oklch(0.55 0 0);
    --accent: oklch(0.16 0 0);
    --accent-foreground: oklch(0.98 0 0);
    --destructive: oklch(0.62 0.17 28);
    --border: oklch(0.2 0 0);
    --input: oklch(0.2 0 0);
    --ring: oklch(0.4 0 0);
    --sidebar: oklch(0.12 0 0);
    --sidebar-foreground: oklch(0.98 0 0);
    --sidebar-primary: oklch(0.98 0 0);
    --sidebar-primary-foreground: oklch(0.08 0 0);
    --sidebar-accent: oklch(0.16 0 0);
    --sidebar-accent-foreground: oklch(0.98 0 0);
    --sidebar-border: oklch(0.2 0 0);
    --sidebar-ring: oklch(0.4 0 0);
  }
  ```

---

### Task 3: Refactor React UI and Add Framer Motion Transitions

**Files:**

- Modify: `src/App.tsx`

- [ ] **Step 1: Import framer-motion components**
      Modify imports at the top of `src/App.tsx` to include `motion` and `AnimatePresence` from `framer-motion`. Remove cyan-themed borders or inline accents and replace with the default monochrome variables (e.g. `bg-primary`, `border-border`).

  ```typescript
  import { motion, AnimatePresence } from "framer-motion";
  ```

- [ ] **Step 2: Convert Left Sidebar to motion component**
      Wrap the Left Sidebar `aside` element inside `AnimatePresence` and make it a `motion.aside` component with spring parameters matching the design spec:

  ```typescript
  <AnimatePresence initial={false}>
    {leftSidebarOpen && (
      <motion.aside
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: 260, opacity: 1 }}
        exit={{ width: 0, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-card border-r border-border flex flex-col h-full shrink-0 overflow-hidden"
      >
        {/* Left Sidebar contents */}
      </motion.aside>
    )}
  </AnimatePresence>
  ```

- [ ] **Step 3: Convert Right Sidebar to motion component**
      Wrap the Right Sidebar `aside` element inside `AnimatePresence` and make it a `motion.aside` component.

  ```typescript
  <AnimatePresence initial={false}>
    {rightSidebarOpen && (
      <motion.aside
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: 300, opacity: 1 }}
        exit={{ width: 0, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-card border-l border-border flex flex-col h-full shrink-0 overflow-hidden"
      >
        {/* Right Sidebar contents */}
      </motion.aside>
    )}
  </AnimatePresence>
  ```

- [ ] **Step 4: Update messages list with slide-up fades**
      Map messages inside a `motion.div` container with reveal configurations:

  ```typescript
  <motion.div
    key={msg.id}
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
    className="flex items-start gap-4 group/message"
  >
    {/* Avatar & Message content */}
  </motion.div>
  ```

- [ ] **Step 5: Apply monochrome styling to input, buttons, and badges**
      Replace Lucide icons accent colors (e.g. `text-primary` when primary was cyan) with pure monochrome classes (e.g. `text-white`, `text-muted-foreground`). Ensure the chat submit button uses `--primary` (white fill on dark, black text) and scales down on click:

  ```typescript
  <motion.button
    whileTap={{ scale: 0.98 }}
    type="submit"
    disabled={!inputText.trim() || isTyping}
    className="absolute right-2.5 w-8 h-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
  >
    <Send className="w-4 h-4 font-bold" />
  </motion.button>
  ```

---

### Task 4: Compilation and Build Checks

**Files:**

- N/A (Verification)

- [ ] **Step 1: Run typecheck**
      Run: `bun run typecheck`
      Expected: Success, no TypeScript compilation errors.

- [ ] **Step 2: Run build**
      Run: `bun run build`
      Expected: Success, output compiled successfully.
