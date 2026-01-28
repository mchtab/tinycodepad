# TinyCodePad

A minimal, macOS-only code editor built with Tauri v2, React, and Monaco Editor. Think "Cursor-like editor feel" without the heavyweight IDE surface.

## Features

- Monaco Editor with syntax highlighting
- Open, Save, Save As (with native dialogs)
- Find bar (Cmd+F)
- Dirty state tracking
- "Open With" support from Finder
- Drag-and-drop file opening
- Window title reflects file name and dirty state

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd+O | Open file |
| Cmd+S | Save |
| Shift+Cmd+S | Save As |
| Cmd+F | Find |
| Enter | Find next (in find bar) |
| Shift+Enter | Find previous (in find bar) |
| Escape | Close find bar |

## Development

### Prerequisites

- Node.js (v18+)
- Rust (via rustup)
- Xcode Command Line Tools

### Dev Mode

```bash
npm install
npm run tauri dev
```

### Production Build

```bash
npm run tauri build
```

The .app bundle will be at `src-tauri/target/release/bundle/macos/TinyCodePad.app`

## Supported File Types

TinyCodePad supports opening the following file types via "Open With" in Finder:

- Text: txt, md
- JavaScript/TypeScript: js, mjs, cjs, ts, mts, cts, jsx, tsx
- Web: html, css, scss, sass, less, xml
- Data: json, yaml, yml, toml
- Systems: c, h, cpp, hpp, cc, cxx
- Languages: py, rb, go, rs, java, swift
- Shell: sh, bash, zsh, fish
- Database: sql

## Testing "Open With"

1. Build the app: `npm run tauri build`
2. Copy to Applications: `cp -r src-tauri/target/release/bundle/macos/TinyCodePad.app /Applications/`
3. Right-click any supported file in Finder
4. Choose "Open With" > TinyCodePad
