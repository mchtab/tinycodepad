# TinyCodePad - Claude Context

## Project Overview

TinyCodePad is a minimal, macOS-only code editor built with Tauri v2, React, and Monaco Editor. The goal is a "Cursor-like editor feel" without the heavyweight IDE surface.

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Tauri v2 (Rust)
- **Editor**: Monaco Editor (@monaco-editor/react)
- **Plugins**: @tauri-apps/plugin-dialog, @tauri-apps/plugin-fs

## Key Constraints

- macOS only
- Single window, single document
- Minimal chrome (no sidebar, no tabs, no settings screens)
- No huge-file expectations
- Basic file operations only (open, save, save as, find)

## Build Commands

```bash
npm install          # Install dependencies
npm run tauri dev    # Development mode
npm run tauri build  # Production build (.app + .dmg)
```

## Project Structure

- `src/` - React frontend (App.tsx is the main component)
- `src-tauri/` - Rust backend
- `src-tauri/src/lib.rs` - Main Tauri app logic including "Open With" handling
- `src-tauri/tauri.conf.json` - Tauri config with file associations
- `src-tauri/capabilities/default.json` - Plugin permissions

## Architecture Notes

### Frontend State
- `content` / `originalContent` - For dirty detection
- `filePath` - Currently open file (null = Untitled)
- `language` - Monaco language mode (auto-detected from extension)

### Backend Commands
- `get_pending_open_urls()` - Returns files opened via "Open With" before React mounted

### File Associations
Configured in `tauri.conf.json` under `bundle.fileAssociations`. Supports: txt, md, json, js/ts/jsx/tsx, py, rb, go, rs, java, c/cpp, swift, yaml, toml, sh, html, css, xml, sql.

## Common Tasks

### Adding a new file type
1. Add extension to `bundle.fileAssociations` in `tauri.conf.json`
2. Add mapping in `getLanguageFromPath()` in `App.tsx`

### Modifying the status bar
Edit the `.status-bar` section in `App.css` and the JSX in `App.tsx`

### Changing keyboard shortcuts
Modify the `handleKeyDown` effect in `App.tsx`
