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
import { ensureSevenPlayMonacoLanguage } from "./sevenPlayMonaco";
import { DemoLanguageServiceClient } from "./languageServiceClient";
import AssetsSelect from "./AssetsSelect";
import {
  defaultTemplateId,
  demoBackend,
  demoDocumentUri,
  demoLanguageId,
  demoTemplates,
  injectAssetUrls,
} from "./templates";
import type { WorkerDiagnostic } from "./languageServiceProtocol";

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

const SELECTED_TEMPLATE_ID_KEY = "selectedTemplateId";

type CompilerDiagnostic = CompileResult["diagnostics"][number];
type MonacoInstance = Parameters<OnMount>[1];
type BundleFailure = {
  message: string;
  kind: "internal" | "diagnostics";
};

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
  initialValue,
  onChange,
  onMount,
}: {
  language: "seven-play";
  path: string;
  initialValue: string;
  onChange: (value: string) => void;
  onMount: OnMount;
}) {
  return (
    <Editor
      language={language}
      defaultLanguage={language}
      defaultValue={initialValue}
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
    />
  );
}

export function App() {
  const workspaceRef = useRef<HTMLElement | null>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<MonacoInstance | null>(null);
  const previewFrameRef = useRef<HTMLIFrameElement | null>(null);
  const languageServiceDisposablesRef = useRef<Array<{ dispose(): void }>>([]);
  const languageServiceClientRef = useRef<DemoLanguageServiceClient | null>(null);
  const sourceTextRef = useRef(
    demoTemplates[sessionStorage.getItem(SELECTED_TEMPLATE_ID_KEY) ?? defaultTemplateId]?.src ??
      demoTemplates[defaultTemplateId]!.src,
  );
  const sourceSyncTimeoutRef = useRef<number | null>(null);
  const diagnosticsRequestIdRef = useRef(0);
  const restoreEditorViewStateRef = useRef<ReturnType<
    NonNullable<Parameters<OnMount>[0]["saveViewState"]>
  > | null>(null);
  const shouldRefocusEditorRef = useRef(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    sessionStorage.getItem(SELECTED_TEMPLATE_ID_KEY) ?? defaultTemplateId,
  );
  const [sourceText, setSourceText] = useState(sourceTextRef.current);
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
        languageServiceClientRef.current = new DemoLanguageServiceClient();

        if (cancelled) {
          languageServiceClientRef.current?.dispose();
          languageServiceClientRef.current = null;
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
      languageServiceClientRef.current?.dispose();
      languageServiceClientRef.current = null;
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
          const result = await compile(injectAssetUrls(sourceTextRef.current), {
            htmlTemplate: initialHtmlTemplate,
            backend: demoBackend,
            fileName: demoDocumentUri,
          });
          const errorDiagnostics = result.diagnostics.filter(
            (diagnostic) => diagnostic.category === 1,
          );

          if (errorDiagnostics.length > 0) {
            const diagnosticFailure: BundleFailure = {
              kind: "diagnostics",
              message: formatCompilerDiagnostics(errorDiagnostics),
            };
            throw diagnosticFailure;
          }

          setBundledHtml(result.html);
          setStatus("Built");
          setStatusTone("green");
        } catch (bundleError) {
          if (isBundleFailure(bundleError) && bundleError.kind === "diagnostics") {
            setStatus("Diagnostics");
            setStatusTone("orange");
            setError(bundleError.message);
            return;
          }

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
    }, 400);

    return () => {
      window.clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, sourceText]);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const model = editor?.getModel();
    const client = languageServiceClientRef.current;

    if (!editor || !monaco || !model || !client) {
      return;
    }

    const requestId = ++diagnosticsRequestIdRef.current;
    const timeoutId = window.setTimeout(() => {
      void client
        .collectDiagnostics(sourceText, demoDocumentUri)
        .then((diagnostics) => {
          if (diagnosticsRequestIdRef.current !== requestId) {
            return;
          }

          monaco.editor.setModelMarkers(
            model,
            "7play-language-service",
            diagnostics.map((diagnostic) => toMonacoMarker(diagnostic, model, monaco)),
          );
        })
        .catch(() => {
          if (diagnosticsRequestIdRef.current !== requestId) {
            return;
          }
          monaco.editor.setModelMarkers(model, "7play-language-service", []);
        });
    }, 150);

    return () => {
      window.clearTimeout(timeoutId);
      if (diagnosticsRequestIdRef.current === requestId) {
        monaco.editor.setModelMarkers(model, "7play-language-service", []);
      }
    };
  }, [sourceText]);

  useEffect(
    () => () => {
      for (const disposable of languageServiceDisposablesRef.current) {
        disposable.dispose();
      }
      languageServiceDisposablesRef.current = [];
    },
    [],
  );

  useEffect(() => {
    const nextTemplateId = sessionStorage.getItem(SELECTED_TEMPLATE_ID_KEY) ?? defaultTemplateId;
    const nextTemplate = demoTemplates[nextTemplateId] ?? demoTemplates[defaultTemplateId]!;

    setSelectedTemplateId(nextTemplateId);
    sourceTextRef.current = nextTemplate.src;
    setSourceText(nextTemplate.src);
  }, []);

  useEffect(
    () => () => {
      if (sourceSyncTimeoutRef.current != null) {
        window.clearTimeout(sourceSyncTimeoutRef.current);
      }
    },
    [],
  );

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
            value={selectedTemplateId}
            onChange={(e) => {
              const templateId = e.target.value;
              const template = demoTemplates[templateId] ?? demoTemplates[defaultTemplateId]!;
              setSelectedTemplateId(templateId);
              sourceTextRef.current = template.src;
              setSourceText(template.src);
              editorRef.current?.getModel()?.setValue(template.src);
              sessionStorage.setItem(SELECTED_TEMPLATE_ID_KEY, templateId);
            }}
          >
            {Object.entries(demoTemplates).map(([k, v]) => (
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
              language={demoLanguageId}
              initialValue={sourceText}
              onChange={(next) => {
                sourceTextRef.current = next;

                if (sourceSyncTimeoutRef.current != null) {
                  window.clearTimeout(sourceSyncTimeoutRef.current);
                }

                sourceSyncTimeoutRef.current = window.setTimeout(() => {
                  setSourceText(sourceTextRef.current);
                }, 120);
              }}
              onMount={(editor, monaco) => {
                editorRef.current = editor;
                monacoRef.current = monaco;
                ensureSevenPlayMonacoLanguage(monaco, demoLanguageId);

                const completionProvider = monaco.languages.registerCompletionItemProvider(
                  demoLanguageId,
                  {
                    async provideCompletionItems(model, position) {
                      const entries = await languageServiceClientRef.current?.getCompletions(
                        model.getValue(),
                        model.uri.toString(),
                        model.getOffsetAt(position),
                      );
                      if (!entries) {
                        return { suggestions: [] };
                      }

                      return {
                        suggestions: entries.map((entry) => ({
                          label: entry.name,
                          kind: toMonacoCompletionKind(entry.kind, monaco),
                          insertText: entry.insertText ?? entry.name,
                          sortText: entry.sortText,
                          detail: entry.kind,
                        })),
                      };
                    },
                  },
                );

                const hoverProvider = monaco.languages.registerHoverProvider(demoLanguageId, {
                  async provideHover(model, position) {
                    const quickInfo = await languageServiceClientRef.current?.getHover(
                      model.getValue(),
                      model.uri.toString(),
                      model.getOffsetAt(position),
                    );
                    if (!quickInfo) {
                      return null;
                    }

                    const startPosition = model.getPositionAt(quickInfo.textSpan.start);
                    const endPosition = model.getPositionAt(
                      quickInfo.textSpan.start + quickInfo.textSpan.length,
                    );
                    return {
                      range: new monaco.Range(
                        startPosition.lineNumber,
                        startPosition.column,
                        endPosition.lineNumber,
                        endPosition.column,
                      ),
                      contents: [
                        {
                          value: quickInfo.signature
                            ? ["```ts", quickInfo.signature, "```"].join("\n")
                            : "",
                        },
                        ...(quickInfo.documentation ? [{ value: quickInfo.documentation }] : []),
                      ].filter((entry) => entry.value),
                    };
                  },
                });

                languageServiceDisposablesRef.current.push(completionProvider, hoverProvider);
              }}
              path={demoDocumentUri}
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

function toMonacoCompletionKind(kind: string, monaco: MonacoInstance) {
  switch (kind) {
    case "function":
    case "method":
      return monaco.languages.CompletionItemKind.Function;
    case "const":
    case "let":
    case "var":
    case "local var":
      return monaco.languages.CompletionItemKind.Variable;
    case "keyword":
      return monaco.languages.CompletionItemKind.Keyword;
    case "property":
      return monaco.languages.CompletionItemKind.Property;
    default:
      return monaco.languages.CompletionItemKind.Text;
  }
}

function toMonacoMarker(
  diagnostic: WorkerDiagnostic,
  model: Parameters<NonNullable<Parameters<OnMount>[0]["getModel"]>>[0],
  monaco: MonacoInstance,
) {
  const start = typeof diagnostic.start === "number" ? diagnostic.start : 0;
  const length = typeof diagnostic.length === "number" ? diagnostic.length : 1;
  const startPosition = model.getPositionAt(start);
  const endPosition = model.getPositionAt(start + Math.max(length, 1));

  return {
    startLineNumber: startPosition.lineNumber,
    startColumn: startPosition.column,
    endLineNumber: endPosition.lineNumber,
    endColumn: endPosition.column,
    message: diagnostic.messageText,
    severity:
      diagnostic.category === 0 ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Error,
    source: diagnostic.source ?? "7play",
  };
}

function isBundleFailure(value: unknown): value is BundleFailure {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    "message" in value &&
    ((value as BundleFailure).kind === "internal" ||
      (value as BundleFailure).kind === "diagnostics")
  );
}
