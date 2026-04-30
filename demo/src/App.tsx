import { useEffect, useState, useTransition } from "react";
import * as esbuild from "esbuild-wasm";
import wasmUrl from "esbuild-wasm/esbuild.wasm?url";

import { createBrowserCompiler } from "tsdown-starter/browser";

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

const initialSource = `{
  "root": {
    "background": "red"
  },
  "objects": [],
  "sprites": []
}`;

export function App() {
  const [sourceText, setSourceText] = useState(initialSource);
  const [bundledHtml, setBundledHtml] = useState("");
  const [status, setStatus] = useState("Initializing esbuild-wasm...");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        await initializeEsbuild();

        if (cancelled) {
          return;
        }

        setReady(true);
        setStatus("Ready");
      } catch (initError) {
        if (cancelled) {
          return;
        }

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
        setStatus("Bundling...");

        try {
          const source = JSON.parse(sourceText);
          const compile = createBrowserCompiler(esbuild);
          const result = await compile(source);

          if (!("html" in result)) {
            throw new Error(result.errors[0]?.message ?? "Invalid schema");
          }

          setBundledHtml(result.html);
          setStatus(`Bundled ${result.html.length.toLocaleString()} chars`);
        } catch (bundleError) {
          setBundledHtml("");
          setStatus("Failed");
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
    if (!ready) {
      return;
    }

    bundle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return (
    <main className="app-shell">
      <header className="status-bar">
        <div className="status-bar__title">
          <span className="status-bar__badge">7play runtime</span>
          <span className="status-bar__state">{status}</span>
        </div>
        <button
          className="status-bar__button"
          disabled={!ready || isPending}
          onClick={bundle}
          type="button"
        >
          {isPending ? "Bundling..." : "Rebuild"}
        </button>
      </header>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="workspace">
        <article className="pane pane--editor">
          <div className="pane__header">
            <h1>Schema JSON</h1>
          </div>
          <textarea
            className="json-editor"
            onChange={(event) => setSourceText(event.target.value)}
            spellCheck={false}
            value={sourceText}
          />
        </article>

        <article className="pane pane--preview">
          <div className="pane__header">
            <h2>Gameplay</h2>
            <span>{bundledHtml ? "live preview" : "Waiting for output"}</span>
          </div>
          <div
            className="preview-frame"
            dangerouslySetInnerHTML={{
              __html: bundledHtml || "",
            }}
            title="Gameplay preview"
          />
        </article>
      </section>
    </main>
  );
}
