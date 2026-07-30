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
