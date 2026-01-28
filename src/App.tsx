import { useState, useRef, useEffect, useCallback } from "react";
import Editor, { OnMount } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import { open, save, confirm } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import "./App.css";

function getLanguageFromPath(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() || "";
  const langMap: Record<string, string> = {
    js: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    jsx: "javascript",
    ts: "typescript",
    mts: "typescript",
    cts: "typescript",
    tsx: "typescript",
    json: "json",
    md: "markdown",
    py: "python",
    rb: "ruby",
    go: "go",
    rs: "rust",
    java: "java",
    c: "c",
    h: "c",
    cpp: "cpp",
    hpp: "cpp",
    cc: "cpp",
    cxx: "cpp",
    swift: "swift",
    yaml: "yaml",
    yml: "yaml",
    toml: "plaintext",
    sh: "shell",
    bash: "shell",
    zsh: "shell",
    fish: "shell",
    html: "html",
    htm: "html",
    css: "css",
    scss: "scss",
    sass: "scss",
    less: "less",
    xml: "xml",
    sql: "sql",
    txt: "plaintext",
  };
  return langMap[ext] || "plaintext";
}

function App() {
  const [content, setContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [filePath, setFilePath] = useState<string | null>(null);
  const [cursorPosition, setCursorPosition] = useState({ line: 1, column: 1 });
  const [language, setLanguage] = useState("plaintext");
  const [showFindBar, setShowFindBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const findInputRef = useRef<HTMLInputElement>(null);

  const isDirty = content !== originalContent;
  const fileName = filePath ? filePath.split("/").pop() : "Untitled";

  const updateWindowTitle = useCallback(async () => {
    const title = isDirty ? `• ${fileName} — TinyCodePad` : `${fileName} — TinyCodePad`;
    await getCurrentWindow().setTitle(title);
  }, [isDirty, fileName]);

  useEffect(() => {
    updateWindowTitle();
  }, [updateWindowTitle]);

  const openFile = useCallback(async (path: string) => {
    try {
      const text = await readTextFile(path);
      setContent(text);
      setOriginalContent(text);
      setFilePath(path);
      setLanguage(getLanguageFromPath(path));
      editorRef.current?.focus();
    } catch (err) {
      console.error("Failed to read file:", err);
      await confirm(`Failed to read file: ${err}`, { title: "Error", kind: "error" });
    }
  }, []);

  const confirmDiscard = useCallback(async (): Promise<boolean> => {
    if (!isDirty) return true;
    const result = await confirm("You have unsaved changes. Discard them?", {
      title: "Discard Changes",
      kind: "warning",
      okLabel: "Discard",
      cancelLabel: "Cancel",
    });
    return result;
  }, [isDirty]);

  const handleOpen = useCallback(async () => {
    if (!(await confirmDiscard())) return;

    const selected = await open({
      multiple: false,
      filters: [
        { name: "All Files", extensions: ["*"] },
        { name: "Text Files", extensions: ["txt", "md", "json", "js", "ts", "tsx", "jsx", "py", "rb", "go", "rs", "java", "c", "cpp", "h", "hpp", "swift", "yaml", "yml", "toml", "sh", "html", "css", "xml", "sql"] },
      ],
    });

    if (selected && typeof selected === "string") {
      await openFile(selected);
    }
  }, [confirmDiscard, openFile]);

  const handleSave = useCallback(async () => {
    if (!filePath) {
      await handleSaveAs();
      return;
    }

    try {
      await writeTextFile(filePath, content);
      setOriginalContent(content);
    } catch (err) {
      console.error("Failed to save file:", err);
      await confirm(`Failed to save file: ${err}`, { title: "Error", kind: "error" });
    }
  }, [filePath, content]);

  const handleSaveAs = useCallback(async () => {
    const selected = await save({
      filters: [
        { name: "All Files", extensions: ["*"] },
      ],
    });

    if (selected) {
      try {
        await writeTextFile(selected, content);
        setFilePath(selected);
        setOriginalContent(content);
        setLanguage(getLanguageFromPath(selected));
      } catch (err) {
        console.error("Failed to save file:", err);
        await confirm(`Failed to save file: ${err}`, { title: "Error", kind: "error" });
      }
    }
  }, [content]);

  const toggleFindBar = useCallback(() => {
    setShowFindBar((prev) => !prev);
    if (!showFindBar) {
      setTimeout(() => findInputRef.current?.focus(), 0);
    } else {
      editorRef.current?.focus();
      setSearchQuery("");
      setMatchCount(null);
      // Clear find decorations
      editorRef.current?.getAction("actions.find")?.run();
      editorRef.current?.trigger("keyboard", "closeFindWidget", null);
    }
  }, [showFindBar]);

  const findNext = useCallback(() => {
    if (!editorRef.current || !searchQuery) return;
    const editor = editorRef.current;
    const model = editor.getModel();
    if (!model) return;

    editor.getAction("actions.findWithSelection")?.run();
    editor.trigger("keyboard", "editor.action.nextMatchFindAction", null);
  }, [searchQuery]);

  const findPrev = useCallback(() => {
    if (!editorRef.current || !searchQuery) return;
    const editor = editorRef.current;
    editor.trigger("keyboard", "editor.action.previousMatchFindAction", null);
  }, [searchQuery]);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
    if (!editorRef.current || !query) {
      setMatchCount(null);
      return;
    }

    const model = editorRef.current.getModel();
    if (!model) return;

    const matches = model.findMatches(query, true, false, false, null, true);
    setMatchCount(matches.length);

    if (matches.length > 0) {
      editorRef.current.setSelection(matches[0].range);
      editorRef.current.revealRangeInCenter(matches[0].range);
    }
  }, []);

  const handleSearchKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) {
        findPrev();
      } else {
        findNext();
      }
    } else if (e.key === "Escape") {
      toggleFindBar();
    }
  }, [findNext, findPrev, toggleFindBar]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "o") {
          e.preventDefault();
          handleOpen();
        } else if (e.key === "s") {
          e.preventDefault();
          if (e.shiftKey) {
            handleSaveAs();
          } else {
            handleSave();
          }
        } else if (e.key === "f") {
          e.preventDefault();
          if (!showFindBar) {
            setShowFindBar(true);
            setTimeout(() => findInputRef.current?.focus(), 0);
          } else {
            findInputRef.current?.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleOpen, handleSave, handleSaveAs, showFindBar]);

  // Handle files opened via "Open With" or drag-drop at OS level
  useEffect(() => {
    const checkPendingFiles = async () => {
      try {
        const urls = await invoke<string[]>("get_pending_open_urls");
        if (urls.length > 0) {
          await openFile(urls[0]);
        }
      } catch (err) {
        console.error("Failed to get pending open URLs:", err);
      }
    };

    checkPendingFiles();

    const unlisten = listen<string[]>("file-opened", async (event) => {
      if (event.payload.length > 0) {
        if (await confirmDiscard()) {
          await openFile(event.payload[0]);
        }
      }
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, [openFile, confirmDiscard]);

  // Handle drag and drop
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        const file = files[0];
        // Get the file path - in Tauri, dropped files have a path property
        const path = (file as unknown as { path?: string }).path;
        if (path && (await confirmDiscard())) {
          await openFile(path);
        }
      }
    };

    document.addEventListener("dragover", handleDragOver);
    document.addEventListener("drop", handleDrop);

    return () => {
      document.removeEventListener("dragover", handleDragOver);
      document.removeEventListener("drop", handleDrop);
    };
  }, [openFile, confirmDiscard]);

  const handleEditorMount: OnMount = (editor) => {
    editorRef.current = editor;
    editor.focus();

    editor.onDidChangeCursorPosition((e) => {
      setCursorPosition({
        line: e.position.lineNumber,
        column: e.position.column,
      });
    });
  };

  const handleEditorChange = (value: string | undefined) => {
    setContent(value || "");
  };

  return (
    <div className="app">
      {showFindBar && (
        <div className="find-bar">
          <input
            ref={findInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Find..."
            className="find-input"
          />
          {matchCount !== null && (
            <span className="match-count">
              {matchCount} {matchCount === 1 ? "match" : "matches"}
            </span>
          )}
          <button className="find-close" onClick={toggleFindBar}>
            ×
          </button>
        </div>
      )}
      <div className="editor-container">
        <Editor
          height="100%"
          language={language}
          value={content}
          onChange={handleEditorChange}
          onMount={handleEditorMount}
          theme="vs-dark"
          options={{
            lineNumbers: "on",
            minimap: { enabled: false },
            wordWrap: "off",
            fontFamily: "Menlo, Monaco, 'Courier New', monospace",
            fontSize: 14,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            renderLineHighlight: "line",
            cursorBlinking: "smooth",
            smoothScrolling: true,
          }}
        />
      </div>
      <div className="status-bar">
        <span className="file-name">
          {fileName}
          {isDirty && <span className="dirty-indicator"> (Edited)</span>}
        </span>
        <span className="cursor-position">
          Ln {cursorPosition.line}, Col {cursorPosition.column}
        </span>
      </div>
    </div>
  );
}

export default App;
