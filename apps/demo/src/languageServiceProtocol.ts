export type WorkerDiagnostic = {
  category: number;
  start?: number;
  length?: number;
  source?: string;
  messageText: string;
};

export type WorkerCompletionEntry = {
  kind: string;
  name: string;
  insertText?: string;
  sortText: string;
};

export type WorkerQuickInfo = {
  documentation: string;
  signature: string;
  textSpan: {
    start: number;
    length: number;
  };
};

export type DiagnosticsRequest = {
  type: "diagnostics";
  source: string;
  fileName: string;
};

export type CompletionsRequest = {
  type: "completions";
  source: string;
  fileName: string;
  position: number;
};

export type HoverRequest = {
  type: "hover";
  source: string;
  fileName: string;
  position: number;
};

export type WorkerRequestPayload = DiagnosticsRequest | CompletionsRequest | HoverRequest;

export type WorkerRequest = WorkerRequestPayload & {
  id: number;
};

export type WorkerResponse =
  | {
      id: number;
      type: "diagnostics";
      diagnostics: WorkerDiagnostic[];
    }
  | {
      id: number;
      type: "completions";
      entries: WorkerCompletionEntry[];
    }
  | {
      id: number;
      type: "hover";
      quickInfo: WorkerQuickInfo | null;
    };
