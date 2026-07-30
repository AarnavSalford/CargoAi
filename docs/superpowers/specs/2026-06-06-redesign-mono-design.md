# Design Spec: Neo-Mono Graphite Redesign

- **Date**: 2026-06-06
- **Status**: Proposed
- **Author**: Antigravity

## 1. Overview & Context

This design document establishes the visual theme and UX system for the Cargo AI Tauri desktop application. The goal is to move away from generic "AI-generated" styling (e.g., standard cyan buttons, wide soft shadows, and excessive roundings) in favor of a restrained, high-density, monochrome graphite aesthetic.

## 2. Color Palette (OKLCH)

We implement a strictly **Restrained** color strategy. Brand personality is conveyed via high-contrast white active elements and fine-line layout chrome, with no colored hues in backgrounds or borders.

| Variable Name            | Value (OKLCH)     | Equivalent Hex | Purpose                                            |
| :----------------------- | :---------------- | :------------- | :------------------------------------------------- |
| `--background`           | `oklch(0.08 0 0)` | `#121212`      | Canvas Background (Obsidian/Deep Charcoal)         |
| `--card`                 | `oklch(0.12 0 0)` | `#1c1c1c`      | Surface Panel Background                           |
| `--popover`              | `oklch(0.12 0 0)` | `#1c1c1c`      | Dropdowns and overlay panels                       |
| `--primary`              | `oklch(0.98 0 0)` | `#fafafa`      | Active/Highlight fill, primary text, high-contrast |
| `--primary-foreground`   | `oklch(0.08 0 0)` | `#121212`      | Text inside primary buttons / highlights           |
| `--secondary`            | `oklch(0.16 0 0)` | `#262626`      | Active hover states, secondary actions             |
| `--secondary-foreground` | `oklch(0.98 0 0)` | `#fafafa`      | Text inside secondary/ghost actions                |
| `--muted`                | `oklch(0.16 0 0)` | `#262626`      | Inactive elements / placeholder backgrounds        |
| `--muted-foreground`     | `oklch(0.55 0 0)` | `#737373`      | Inactive captions, sidebar subtext, descriptions   |
| `--border`               | `oklch(0.20 0 0)` | `#333333`      | Layout separators, button borders, inputs          |
| `--input`                | `oklch(0.20 0 0)` | `#333333`      | Form control borders                               |
| `--ring`                 | `oklch(0.40 0 0)` | `#666666`      | Focus indicators / focus rings                     |

## 3. Typography

The type system balances density and technical precision:

- **System / UI Copy**: `Inter` (sans-serif stack). Used for headers, action buttons, sidebars, settings, and navigation tabs.
- **Developer Assets & Logs**: `JetBrains Mono` (monospace stack). Used for file trees, path names, git commands, CLI/Agent logs, and code editor/block blocks.
- **Headings & Hierarchy**:
  - Headings are set with a tight spacing of `-0.015em` to `-0.02em`.
  - Radios/Ratios are kept compact (`1.15` - `1.20` range) to maximize information density.
  - Body UI font size is set to `13px` / `14px` (monospace outputs at `12px`).

## 4. Components & Interactivity

To prevent standard "AI templates" feel, we enforce these concrete constraints:

- **Borders & Shadows**:
  - No side-stripe borders (e.g., colored thick lines on alert cards).
  - No overlapping drop shadows with borders. All shadows are removed, using clean flat borders.
- **Corners / Radii**:
  - Border radius is capped at `6px` (`var(--radius)` is set to `0.375rem`), giving elements a crisp, structured, and modern look.
- **Framer Motion Micro-interactions**:
  - **Sidebar Folding**: The left and right sidebars collapse smoothly. Instead of a basic layout shift, we use Framer Motion's `motion.aside` and `motion.div` to animate both `width` and `opacity` together using custom spring transition configs.
  - **Message Slide-Up**: Chat messages slide up slightly (+8px) and fade in over `150ms` using `cubic-bezier(0.16, 1, 0.3, 1)`.
  - **Tactile Hover/Click**: Buttons and action elements scale down slightly to `0.98` on click to provide tactile feedback.
  - **Reduced Motion**: If a user has `prefers-reduced-motion: reduce` configured, we bypass transition curves in favor of instant fades and layout shifts.

## 5. Verification Plan

1. **Typing & Linting**:
   - Run typescript compilation (`tsc --noEmit`) to verify no components are broken.
   - Run vite build to ensure production bundling works.
2. **Visual Verification**:
   - Verify layout spacing is consistent.
   - Confirm OKLCH contrast ratios meet WCAG AA standards.
