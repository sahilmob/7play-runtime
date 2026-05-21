import {
  collectSevenPlayDiagnostics,
  getSevenPlaySyntheticCompletionsAtPosition,
  getSevenPlaySyntheticQuickInfoAtPosition,
} from "@7play/language-service/browser";
import type {
  WorkerCompletionEntry,
  WorkerDiagnostic,
  WorkerQuickInfo,
  WorkerRequest,
  WorkerResponse,
} from "./languageServiceProtocol";

function flattenDiagnosticMessageText(message: unknown): string {
  if (typeof message === "string") {
    return message;
  }
  if (
    typeof message === "object" &&
    message !== null &&
    "messageText" in message &&
    typeof (message as { messageText: unknown }).messageText !== "undefined"
  ) {
    const node = message as { messageText: unknown; next?: Array<{ messageText: unknown }> };
    return [
      flattenDiagnosticMessageText(node.messageText),
      ...(node.next?.map((entry) => flattenDiagnosticMessageText(entry.messageText)) ?? []),
    ]
      .filter(Boolean)
      .join("\n");
  }

  return String(message ?? "");
}

function serializeDiagnostics(source: string, fileName: string): WorkerDiagnostic[] {
  return collectSevenPlayDiagnostics(source, { fileName }).map((diagnostic) => ({
    category: diagnostic.category,
    start: diagnostic.start,
    length: diagnostic.length,
    source: diagnostic.source,
    messageText: flattenDiagnosticMessageText(diagnostic.messageText),
  }));
}

function serializeCompletions(
  source: string,
  fileName: string,
  position: number,
): WorkerCompletionEntry[] {
  const completions = getSevenPlaySyntheticCompletionsAtPosition(source, position, { fileName });
  if (!completions) {
    return [];
  }

  return completions.entries.map((entry) => ({
    kind: entry.kind,
    name: entry.name,
    insertText: entry.insertText,
    sortText: entry.sortText,
  }));
}

function serializeQuickInfo(
  source: string,
  fileName: string,
  position: number,
): WorkerQuickInfo | null {
  const quickInfo = getSevenPlaySyntheticQuickInfoAtPosition(source, position, { fileName });
  if (!quickInfo) {
    return null;
  }

  return {
    documentation: quickInfo.documentation?.map((part) => part.text).join("\n") ?? "",
    signature: quickInfo.displayParts?.map((part) => part.text).join("") ?? "",
    textSpan: {
      start: quickInfo.textSpan.start,
      length: quickInfo.textSpan.length,
    },
  };
}

self.addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  let response: WorkerResponse;

  switch (request.type) {
    case "diagnostics":
      response = {
        id: request.id,
        type: "diagnostics",
        diagnostics: serializeDiagnostics(request.source, request.fileName),
      };
      break;
    case "completions":
      response = {
        id: request.id,
        type: "completions",
        entries: serializeCompletions(request.source, request.fileName, request.position),
      };
      break;
    case "hover":
      response = {
        id: request.id,
        type: "hover",
        quickInfo: serializeQuickInfo(request.source, request.fileName, request.position),
      };
      break;
  }

  self.postMessage(response);
});
