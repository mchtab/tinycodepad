# Architecture

TinyCodePad is a minimal code editor built with Tauri v2 (Rust backend) and React (TypeScript frontend) using Monaco Editor.

## Project Structure

```
tinycodepad/
├── src/                    # React frontend
│   ├── App.tsx            # Main application component
│   ├── App.css            # Styles
│   ├── main.tsx           # React entry point
│   └── vite-env.d.ts      # Vite type declarations
├── src-tauri/             # Tauri/Rust backend
│   ├── src/
│   │   ├── lib.rs         # Main Tauri app logic
│   │   └── main.rs        # Entry point
│   ├── capabilities/
│   │   └── default.json   # Permission capabilities
│   ├── Cargo.toml         # Rust dependencies
│   └── tauri.conf.json    # Tauri configuration
├── index.html             # HTML entry point
├── package.json           # Node dependencies
└── vite.config.ts         # Vite configuration
```

## Frontend State (App.tsx)

| State Variable | Type | Purpose |
|----------------|------|---------|
| `content` | string | Current editor content |
| `originalContent` | string | Content at last save (for dirty detection) |
| `filePath` | string \| null | Path to currently open file |
| `cursorPosition` | {line, column} | Current cursor position |
| `language` | string | Monaco language mode |
| `showFindBar` | boolean | Find bar visibility |
| `searchQuery` | string | Current search text |
| `matchCount` | number \| null | Number of search matches |

### Derived State

- `isDirty`: `content !== originalContent`
- `fileName`: basename of `filePath` or "Untitled"

## Backend Commands (lib.rs)

| Command | Parameters | Returns | Purpose |
|---------|------------|---------|---------|
| `get_pending_open_urls` | none | `Vec<String>` | Get files opened via "Open With" |

## Tauri Plugins

| Plugin | Purpose |
|--------|---------|
| `tauri-plugin-dialog` | Native open/save dialogs, confirmation dialogs |
| `tauri-plugin-fs` | File read/write operations |
| `tauri-plugin-opener` | (included by default) |

## Event Flow

### Opening a File

1. User triggers open (Cmd+O, drag-drop, or "Open With")
2. If dirty, show confirmation dialog
3. Call `readTextFile()` from `@tauri-apps/plugin-fs`
4. Update `content`, `originalContent`, `filePath`, `language`
5. Update window title via `getCurrentWindow().setTitle()`

### Saving a File

1. User triggers save (Cmd+S)
2. If no `filePath`, trigger Save As flow
3. Call `writeTextFile()` from `@tauri-apps/plugin-fs`
4. Set `originalContent = content` (clears dirty state)

### "Open With" Flow

1. macOS sends `RunEvent::Opened` with file URLs
2. Rust stores URLs in `PendingOpenUrls` state
3. Rust emits `file-opened` event to frontend
4. Frontend listens for event and opens first file
5. On startup, frontend also calls `get_pending_open_urls` to catch files opened before React mounted

## File Type Detection

The `getLanguageFromPath()` function maps file extensions to Monaco language IDs for syntax highlighting. Supported languages include JavaScript, TypeScript, Python, Rust, Go, and many others.

## Capabilities

The app requires these permissions (defined in `capabilities/default.json`):

- `core:default` - Basic Tauri functionality
- `core:window:allow-set-title` - Update window title
- `dialog:*` - Open/save/confirm dialogs
- `fs:allow-read-text-file` - Read files
- `fs:allow-write-text-file` - Write files
