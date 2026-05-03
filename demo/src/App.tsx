import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from "react";
import * as esbuild from "esbuild-wasm";
import wasmUrl from "esbuild-wasm/esbuild.wasm?url";
import Editor, { useMonaco, type OnMount } from "@monaco-editor/react";

import templates from "./templates";
import {
  BooleanExpr,
  createBrowserCompiler,
  Entity,
  ScalarExpr,
  Schema,
  StringExpr,
  System,
  Vec2Expr,
} from "tsdown-starter/browser";
import AssetsSelect from "./AssetsSelect";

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

const MODEL_URI = "inmemory://model/runtime-schema.json";
const JSON_SCHEMA_URI = "inmemory://schema/runtime-schema-definition.json";
const ENTITY_SCHEMA_URI = "inmemory://schema/Entity";
const SYSTEM_SCHEMA_URI = "inmemory://schema/System";
const BOOLEAN_EXPR_SCHEMA_URI = "inmemory://schema/BooleanExpr";
const SCALAR_EXPR_SCHEMA_URI = "inmemory://schema/ScalarExpr";
const STRING_EXPR_SCHEMA_URI = "inmemory://schema/StringExpr";
const VEC2_EXPR_SCHEMA_URI = "inmemory://schema/Vec2Expr";
const SELECTED_TEMPLATE_ID_KEY = "selectedTemplateId";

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
        width: min(92vw, 960px);
        height: min(70vh, 540px);
        border-radius: 20px;
        box-shadow: 0 30px 80px rgba(15, 23, 42, 0.45);
      }
    </style>
  </head>
  <body></body>
</html>`;

type MonacoJsonApi = {
  jsonDefaults: {
    setDiagnosticsOptions(options: {
      allowComments: boolean;
      enableSchemaRequest: boolean;
      schemas: Array<{
        fileMatch: string[];
        schema: object;
        uri: string;
      }>;
      validate: boolean;
    }): void;
  };
};

function SchemaEditor({
  value,
  onChange,
  onMount,
}: {
  value: string;
  onChange: (value: string) => void;
  onMount: OnMount;
}) {
  const monaco = useMonaco();

  useEffect(() => {
    if (!monaco) {
      return;
    }

    const jsonApi = monaco.languages.json as unknown as MonacoJsonApi;

    jsonApi.jsonDefaults.setDiagnosticsOptions({
      validate: true,
      allowComments: false,
      enableSchemaRequest: false,
      schemas: [
        {
          uri: JSON_SCHEMA_URI,
          fileMatch: [MODEL_URI],
          schema: Schema,
        },
        {
          uri: ENTITY_SCHEMA_URI,
          fileMatch: [],
          schema: Entity,
        },
        {
          uri: SYSTEM_SCHEMA_URI,
          fileMatch: [],
          schema: System,
        },
        {
          uri: BOOLEAN_EXPR_SCHEMA_URI,
          fileMatch: [],
          schema: BooleanExpr,
        },
        {
          uri: SCALAR_EXPR_SCHEMA_URI,
          fileMatch: [],
          schema: ScalarExpr,
        },
        {
          uri: STRING_EXPR_SCHEMA_URI,
          fileMatch: [],
          schema: StringExpr,
        },
        {
          uri: VEC2_EXPR_SCHEMA_URI,
          fileMatch: [],
          schema: Vec2Expr,
        },
      ],
    });
  }, [monaco]);

  return (
    <Editor
      defaultLanguage="json"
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
      path={MODEL_URI}
      theme="vs-dark"
      value={value}
    />
  );
}

export function App() {
  const workspaceRef = useRef<HTMLElement | null>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const restoreEditorViewStateRef = useRef<ReturnType<
    NonNullable<Parameters<OnMount>[0]["saveViewState"]>
  > | null>(null);
  const shouldRefocusEditorRef = useRef(false);
  const [sourceText, setSourceText] = useState(
    JSON.stringify(
      (templates as any)[
        sessionStorage.getItem(SELECTED_TEMPLATE_ID_KEY) ?? "firstGame"
      ]?.src ?? (templates as any)["firstGame"].src,
      null,
      2,
    ),
  );
  const [bundledHtml, setBundledHtml] = useState("");
  const [status, setStatus] = useState("Initializing");
  const [statusTone, setStatusTone] = useState<"green" | "orange" | "red">(
    "orange",
  );
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [editorHeight, setEditorHeight] = useState<number | null>(null);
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
        setError(
          initError instanceof Error ? initError.message : String(initError),
        );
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
            restoreEditorViewStateRef.current =
              editorRef.current.saveViewState();
          }

          const source = JSON.parse(sourceText);
          const compile = createBrowserCompiler(esbuild);
          const result = await compile(source, {
            htmlTemplate: initialHtmlTemplate,
          });

          if (!("html" in result)) {
            throw new Error(result.errors[0]?.message ?? "Invalid schema");
          }

          setBundledHtml(result.html);
          setStatus("Built");
          setStatusTone("green");
        } catch (bundleError) {
          setBundledHtml("");
          setStatus("Failed");
          setStatusTone("red");
          setError(
            bundleError instanceof Error
              ? bundleError.message
              : String(bundleError),
          );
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
  }, [ready, sourceText]);

  const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const workspace = workspaceRef.current;

    if (!workspace) {
      return;
    }

    const handle = event.currentTarget;
    const workspaceRect = workspace.getBoundingClientRect();
    const minPaneHeight = 160;

    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    setIsResizing(true);

    const resize = (clientY: number) => {
      const nextHeight = clientY - workspaceRect.top;
      const maxPaneHeight = workspaceRect.height - minPaneHeight;
      const clampedHeight = Math.min(
        Math.max(nextHeight, minPaneHeight),
        maxPaneHeight,
      );

      setEditorHeight(clampedHeight);
    };

    resize(event.clientY);

    const onPointerMove = (moveEvent: PointerEvent) => {
      resize(moveEvent.clientY);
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
            <span
              aria-hidden="true"
              className={`status-bar__dot status-bar__dot--${statusTone}`}
            />
            <span className="status-bar__state">{status}</span>
          </div>
          <button type="button" disabled={isPending} onClick={bundle}>
            Build
          </button>
        </div>
        <div className="status-bar-group">
          <select
            value={
              sessionStorage.getItem(SELECTED_TEMPLATE_ID_KEY) ?? "firstGame"
            }
            onChange={(e) => {
              setSourceText(
                JSON.stringify((templates as any)[e.target.value].src, null, 2),
              );
              sessionStorage.setItem(SELECTED_TEMPLATE_ID_KEY, e.target.value);
            }}
          >
            {Object.entries(templates).map(([k, v]) => (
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
          style={
            editorHeight
              ? { height: `${editorHeight}px`, flex: "0 0 auto" }
              : undefined
          }
        >
          <div className="editor-host">
            <SchemaEditor
              onChange={setSourceText}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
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
          <iframe
            className="preview-frame"
            srcDoc={bundledHtml || initialHtmlTemplate}
            title="Gameplay preview"
          />
        </section>

        {isResizing ? <div className="resize-overlay" /> : null}
      </section>
    </main>
  );
}
