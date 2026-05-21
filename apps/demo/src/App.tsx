import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from "react";
import * as esbuild from "esbuild-wasm";
import wasmUrl from "esbuild-wasm/esbuild.wasm?url";
import Editor, { type OnMount } from "@monaco-editor/react";

import type { CompileResult } from "@7play/api";
import { createBrowserCompiler } from "@7play/api/browser";
import AssetsSelect from "./AssetsSelect";
import { defaultTemplateIds, demoTemplateGroups, type DemoMode } from "./templates";

let esbuildInitialization: Promise<void> | null = null;

const initializeEsbuild = () => {
  if (!esbuildInitialization) {
    esbuildInitialization = esbuild.initialize({
      wasmURL: wasmUrl,
      worker: true,
    });
  }

  return esbuildInitialization;
};

const SELECTED_MODE_KEY = "selectedDemoMode";
const SELECTED_TEMPLATE_ID_KEY_PREFIX = "selectedTemplateId:";

type CompilerDiagnostic = CompileResult["diagnostics"][number];

const formatCompilerDiagnostic = (diagnostic: CompilerDiagnostic) => {
  const message =
    typeof diagnostic.messageText === "string"
      ? diagnostic.messageText
      : diagnostic.messageText.messageText;
  const lineAndCharacter =
    diagnostic.file && typeof diagnostic.start === "number"
      ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
      : null;
  const location = lineAndCharacter
    ? `:${lineAndCharacter.line + 1}:${lineAndCharacter.character + 1}`
    : "";

  return `${diagnostic.file?.fileName ?? "source"}${location} - ${message}`;
};

const formatCompilerDiagnostics = (diagnostics: CompilerDiagnostic[]) =>
  diagnostics.map(formatCompilerDiagnostic).join("\n");

const initialHtmlTemplate = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      html, body {
        margin: 0;
        height: 100%;
        background: #0f172a;
      }

      body {
        display: grid;
        place-items: center;
      }

      canvas {
        display: block;
        width: min(92vw, 960px);
        height: min(70vh, 540px);
        border-radius: 20px;
        box-shadow: 0 30px 80px rgba(15, 23, 42, 0.45);
      }
    </style>
  </head>
  <body></body>
</html>`;

function SourceEditor({
  language,
  path,
  value,
  onChange,
  onMount,
}: {
  language: "seven-play";
  path: string;
  value: string;
  onChange: (value: string) => void;
  onMount: OnMount;
}) {
  return (
    <Editor
      language={language}
      defaultLanguage={language}
      onChange={(next) => onChange(next ?? "")}
      onMount={onMount}
      options={{
        automaticLayout: true,
        formatOnPaste: true,
        formatOnType: true,
        minimap: { enabled: false },
        padding: { top: 18 },
        scrollBeyondLastLine: false,
        wordWrap: "on",
      }}
      path={path}
      theme="vs-dark"
      value={value}
    />
  );
}

export function App() {
  const workspaceRef = useRef<HTMLElement | null>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const previewFrameRef = useRef<HTMLIFrameElement | null>(null);
  const restoreEditorViewStateRef = useRef<ReturnType<
    NonNullable<Parameters<OnMount>[0]["saveViewState"]>
  > | null>(null);
  const shouldRefocusEditorRef = useRef(false);
  const [mode, setMode] = useState<DemoMode>(
    (sessionStorage.getItem(SELECTED_MODE_KEY) as DemoMode) ?? "2d",
  );
  const currentGroup = demoTemplateGroups[mode];
  const selectedTemplateStorageKey = `${SELECTED_TEMPLATE_ID_KEY_PREFIX}${mode}`;
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    sessionStorage.getItem(selectedTemplateStorageKey) ?? defaultTemplateIds[mode],
  );
  const [sourceText, setSourceText] = useState(
    currentGroup.templates[selectedTemplateId]?.src ??
      currentGroup.templates[defaultTemplateIds[mode]]!.src,
  );
  const [bundledHtml, setBundledHtml] = useState("");
  const [status, setStatus] = useState("Initializing");
  const [statusTone, setStatusTone] = useState<"green" | "orange" | "red">("orange");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [editorWidth, setEditorWidth] = useState<number | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        await initializeEsbuild();

        if (cancelled) {
          return;
        }

        setReady(true);
        setStatus("Built");
        setStatusTone("green");
      } catch (initError) {
        if (cancelled) {
          return;
        }

        setStatusTone("red");
        setError(initError instanceof Error ? initError.message : String(initError));
        setStatus("Initialization failed");
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  const bundle = () => {
    startTransition(() => {
      void (async () => {
        setError("");
        setStatus("Building");
        setStatusTone("orange");

        try {
          if (editorRef.current) {
            shouldRefocusEditorRef.current = editorRef.current.hasTextFocus();
            restoreEditorViewStateRef.current = editorRef.current.saveViewState();
          }

          const compile = createBrowserCompiler(esbuild);
          const result = await compile(sourceText, {
            htmlTemplate: initialHtmlTemplate,
            backend: currentGroup.backend,
            fileName: currentGroup.documentUri,
          });
          const errorDiagnostics = result.diagnostics.filter(
            (diagnostic) => diagnostic.category === 1,
          );

          if (errorDiagnostics.length > 0) {
            throw new Error(formatCompilerDiagnostics(errorDiagnostics));
          }

          setBundledHtml(result.html);
          setStatus("Built");
          setStatusTone("green");
        } catch (bundleError) {
          setBundledHtml("");
          setStatus("Failed");
          setStatusTone("red");
          setError(bundleError instanceof Error ? bundleError.message : String(bundleError));
        }
      })();
    });
  };

  useEffect(() => {
    if (!bundledHtml || !editorRef.current || !shouldRefocusEditorRef.current) {
      return;
    }

    const editor = editorRef.current;
    const viewState = restoreEditorViewStateRef.current;

    const frame = window.requestAnimationFrame(() => {
      if (viewState) {
        editor.restoreViewState(viewState);
      }

      editor.focus();
      shouldRefocusEditorRef.current = false;
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [bundledHtml]);

  useEffect(() => {
    const mirrorDebugApi = () => {
      const frameWindow = previewFrameRef.current?.contentWindow as
        | (Window & { __sevenPlayDebug?: unknown })
        | undefined;
      const hostWindow = window as Window & { __sevenPlayDebug?: unknown };
      if (frameWindow?.__sevenPlayDebug !== undefined) {
        hostWindow.__sevenPlayDebug = frameWindow.__sevenPlayDebug;
      }
    };

    const frame = previewFrameRef.current;
    let timeoutId: number | undefined;
    let intervalId: number | undefined;
    let stopId: number | undefined;

    const handleLoad = () => {
      mirrorDebugApi();
      if (timeoutId) window.clearTimeout(timeoutId);
      if (intervalId) window.clearInterval(intervalId);
      if (stopId) window.clearTimeout(stopId);
      timeoutId = window.setTimeout(mirrorDebugApi, 250);
      intervalId = window.setInterval(mirrorDebugApi, 500);
      stopId = window.setTimeout(() => {
        window.clearInterval(intervalId);
      }, 5000);
    };

    if (frame) {
      frame.addEventListener("load", handleLoad);
    }

    mirrorDebugApi();

    return () => {
      if (frame) {
        frame.removeEventListener("load", handleLoad);
      }
      if (timeoutId) window.clearTimeout(timeoutId);
      if (intervalId) window.clearInterval(intervalId);
      if (stopId) window.clearTimeout(stopId);
      delete (window as Window & { __sevenPlayDebug?: unknown }).__sevenPlayDebug;
    };
  }, [bundledHtml]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      bundle();
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentGroup, ready, sourceText]);

  useEffect(() => {
    const nextStorageKey = `${SELECTED_TEMPLATE_ID_KEY_PREFIX}${mode}`;
    const nextTemplateId = sessionStorage.getItem(nextStorageKey) ?? defaultTemplateIds[mode];
    const nextTemplate =
      demoTemplateGroups[mode].templates[nextTemplateId] ??
      demoTemplateGroups[mode].templates[defaultTemplateIds[mode]]!;

    setSelectedTemplateId(nextTemplateId);
    setSourceText(nextTemplate.src);
    sessionStorage.setItem(SELECTED_MODE_KEY, mode);
  }, [mode]);

  const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const workspace = workspaceRef.current;

    if (!workspace) {
      return;
    }

    const handle = event.currentTarget;
    const workspaceRect = workspace.getBoundingClientRect();
    const isDesktopLayout = window.matchMedia("(min-width: 961px)").matches;

    if (!isDesktopLayout) {
      return;
    }

    const minPaneWidth = 360;

    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    setIsResizing(true);

    const resize = (clientX: number) => {
      const nextWidth = clientX - workspaceRect.left;
      const maxPaneWidth = workspaceRect.width - minPaneWidth;
      const clampedWidth = Math.min(Math.max(nextWidth, minPaneWidth), maxPaneWidth);

      setEditorWidth(clampedWidth);
    };

    resize(event.clientX);

    const onPointerMove = (moveEvent: PointerEvent) => {
      resize(moveEvent.clientX);
    };

    const onPointerUp = () => {
      if (handle.hasPointerCapture(event.pointerId)) {
        handle.releasePointerCapture(event.pointerId);
      }

      setIsResizing(false);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  return (
    <main className="app-shell">
      <header className="status-bar">
        <div className="status-bar-group">
          <div className="status-bar__title">
            <span aria-hidden="true" className={`status-bar__dot status-bar__dot--${statusTone}`} />
            <span className="status-bar__state">{status}</span>
          </div>
          <button type="button" disabled={isPending} onClick={bundle}>
            Build
          </button>
        </div>
        <div className="status-bar-group status-bar-group__right">
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as DemoMode);
            }}
          >
            <option value="2d">2D / Kaplay</option>
            <option value="3d">3D / Three.js + bitECS</option>
          </select>
          <select
            value={selectedTemplateId}
            onChange={(e) => {
              const templateId = e.target.value;
              const template =
                demoTemplateGroups[mode].templates[templateId] ??
                demoTemplateGroups[mode].templates[defaultTemplateIds[mode]]!;
              setSelectedTemplateId(templateId);
              setSourceText(template.src);
              sessionStorage.setItem(selectedTemplateStorageKey, templateId);
            }}
          >
            {Object.entries(currentGroup.templates).map(([k, v]) => (
              <option key={k} value={k}>
                {v.title}
              </option>
            ))}
          </select>
          <AssetsSelect />
        </div>
      </header>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="workspace" ref={workspaceRef}>
        <section
          className="editor-pane"
          style={editorWidth ? { width: `${editorWidth}px`, flex: "0 0 auto" } : undefined}
        >
          <div className="editor-host">
            <SourceEditor
              language={currentGroup.languageId}
              onChange={setSourceText}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
              path={currentGroup.documentUri}
              value={sourceText}
            />
          </div>
        </section>

        <div
          aria-label="Resize editor and preview"
          className="splitter"
          onPointerDown={startResize}
          role="separator"
        />

        <section className="preview-pane">
          <div className="preview-device">
            <div className="preview-device__speaker" />
            <div className="preview-device__screen">
              <iframe
                className="preview-frame"
                ref={previewFrameRef}
                srcDoc={bundledHtml || initialHtmlTemplate}
                title="Gameplay preview"
              />
            </div>
          </div>
        </section>

        {isResizing ? <div className="resize-overlay" /> : null}
      </section>
    </main>
  );
}
