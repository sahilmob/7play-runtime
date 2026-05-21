import LanguageServiceWorker from "./languageService.worker?worker";
import type {
  WorkerCompletionEntry,
  WorkerDiagnostic,
  WorkerQuickInfo,
  WorkerRequestPayload,
  WorkerResponse,
} from "./languageServiceProtocol";

type PendingRequest<T> = {
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
};

export class DemoLanguageServiceClient {
  private readonly worker: Worker;
  private nextRequestId = 1;
  private readonly pending = new Map<number, PendingRequest<unknown>>();

  constructor() {
    this.worker = new LanguageServiceWorker();
    this.worker.addEventListener("message", this.handleMessage);
    this.worker.addEventListener("error", this.handleError);
  }

  dispose() {
    this.worker.removeEventListener("message", this.handleMessage);
    this.worker.removeEventListener("error", this.handleError);
    this.worker.terminate();
    for (const request of this.pending.values()) {
      request.reject(new Error("Language service worker disposed"));
    }
    this.pending.clear();
  }

  collectDiagnostics(source: string, fileName: string): Promise<WorkerDiagnostic[]> {
    return this.sendRequest<WorkerDiagnostic[]>({
      type: "diagnostics",
      source,
      fileName,
    });
  }

  getCompletions(
    source: string,
    fileName: string,
    position: number,
  ): Promise<WorkerCompletionEntry[]> {
    return this.sendRequest<WorkerCompletionEntry[]>({
      type: "completions",
      source,
      fileName,
      position,
    });
  }

  getHover(source: string, fileName: string, position: number): Promise<WorkerQuickInfo | null> {
    return this.sendRequest<WorkerQuickInfo | null>({
      type: "hover",
      source,
      fileName,
      position,
    });
  }

  private sendRequest<T>(payload: WorkerRequestPayload): Promise<T> {
    const id = this.nextRequestId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.worker.postMessage({ ...payload, id });
    });
  }

  private handleMessage = (event: MessageEvent<WorkerResponse>) => {
    const response = event.data;
    const pending = this.pending.get(response.id);
    if (!pending) {
      return;
    }

    this.pending.delete(response.id);

    switch (response.type) {
      case "diagnostics":
        pending.resolve(response.diagnostics);
        break;
      case "completions":
        pending.resolve(response.entries);
        break;
      case "hover":
        pending.resolve(response.quickInfo);
        break;
    }
  };

  private handleError = (event: ErrorEvent) => {
    const error = event.error instanceof Error ? event.error : new Error(event.message);
    for (const request of this.pending.values()) {
      request.reject(error);
    }
    this.pending.clear();
  };
}
