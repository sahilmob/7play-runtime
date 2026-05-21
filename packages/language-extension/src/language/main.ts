import {
  createConnection,
  CompletionItem,
  CompletionItemKind,
  Diagnostic,
  DiagnosticSeverity,
  Hover,
  InitializeParams,
  InitializeResult,
  MarkupKind,
  ProposedFeatures,
  TextDocumentSyncKind,
} from "vscode-languageserver/node.js";
import { TextDocuments } from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";
import type { CompletionEntry, Diagnostic as TsDiagnostic } from "typescript";
import {
  collectSevenPlayDiagnostics,
  getSevenPlaySyntheticCompletionsAtPosition,
  getSevenPlaySyntheticQuickInfoAtPosition,
} from "@7play/language-service/service";

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);

connection.onInitialize(
  (_params: InitializeParams): InitializeResult => ({
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      completionProvider: {},
      hoverProvider: true,
    },
  }),
);

documents.onDidOpen((event) => {
  validateDocument(event.document);
});

documents.onDidChangeContent((event) => {
  validateDocument(event.document);
});

documents.onDidClose((event) => {
  connection.sendDiagnostics({ uri: event.document.uri, diagnostics: [] });
});

connection.onCompletion((params) => {
  const document = documents.get(params.textDocument.uri);
  if (!document) {
    return [];
  }

  const completions = getSevenPlaySyntheticCompletionsAtPosition(
    document.getText(),
    document.offsetAt(params.position),
    {
      fileName: uriToFileName(document.uri),
    },
  );
  if (!completions) {
    return [];
  }

  return completions.entries.map<CompletionItem>((entry: CompletionEntry) => ({
    label: entry.name,
    kind: completionItemKind(entry.kind),
    detail: entry.kindModifiers || undefined,
    sortText: entry.sortText,
    insertText: entry.insertText,
  }));
});

connection.onHover((params): Hover | null => {
  const document = documents.get(params.textDocument.uri);
  if (!document) {
    return null;
  }

  const quickInfo = getSevenPlaySyntheticQuickInfoAtPosition(
    document.getText(),
    document.offsetAt(params.position),
    {
      fileName: uriToFileName(document.uri),
    },
  );
  if (!quickInfo) {
    return null;
  }

  return {
    contents: {
      kind: MarkupKind.Markdown,
      value: formatQuickInfo(quickInfo),
    },
    range: {
      start: document.positionAt(quickInfo.textSpan.start),
      end: document.positionAt(quickInfo.textSpan.start + quickInfo.textSpan.length),
    },
  };
});

documents.listen(connection);
connection.listen();

function validateDocument(document: TextDocument) {
  const diagnostics = collectSevenPlayDiagnostics(document.getText(), {
    fileName: uriToFileName(document.uri),
  }).map((diagnostic: TsDiagnostic) => toLspDiagnostic(document, diagnostic));

  connection.sendDiagnostics({
    uri: document.uri,
    diagnostics,
  });
}

function toLspDiagnostic(
  document: TextDocument,
  diagnostic: {
    category: number;
    code?: number | string;
    length?: number;
    messageText: string | { messageText: string; next?: unknown[] };
    start?: number;
    source?: string;
  },
): Diagnostic {
  const start = diagnostic.start ?? 0;
  const length = diagnostic.length ?? 0;

  return {
    severity: toDiagnosticSeverity(diagnostic.category),
    range: {
      start: document.positionAt(start),
      end: document.positionAt(start + length),
    },
    message: flattenMessageText(diagnostic.messageText),
    code: diagnostic.code,
    source: diagnostic.source ?? "7play",
  };
}

function toDiagnosticSeverity(category: number): DiagnosticSeverity {
  switch (category) {
    case 1:
      return DiagnosticSeverity.Error;
    case 0:
      return DiagnosticSeverity.Warning;
    case 2:
      return DiagnosticSeverity.Information;
    case 3:
    default:
      return DiagnosticSeverity.Hint;
  }
}

function flattenMessageText(
  messageText: string | { messageText: string; next?: unknown[] },
): string {
  if (typeof messageText === "string") {
    return messageText;
  }

  const nested = Array.isArray(messageText.next)
    ? messageText.next
        .filter((entry): entry is { messageText: string; next?: unknown[] } => {
          return typeof entry === "object" && entry !== null && "messageText" in entry;
        })
        .map((entry) => flattenMessageText(entry))
    : [];

  return [messageText.messageText, ...nested].join(" ");
}

function formatQuickInfo(quickInfo: {
  displayParts?: Array<{ text: string }>;
  documentation?: Array<{ text: string }>;
}): string {
  const signature = quickInfo.displayParts?.map((part) => part.text).join("") ?? "";
  const documentation = quickInfo.documentation?.map((part) => part.text).join("\n") ?? "";

  if (!signature && !documentation) {
    return "";
  }

  if (!documentation) {
    return ["```ts", signature, "```"].join("\n");
  }

  return ["```ts", signature, "```", "", documentation].join("\n");
}

function completionItemKind(kind: string): CompletionItemKind {
  switch (kind) {
    case "function":
    case "method":
      return CompletionItemKind.Function;
    case "property":
      return CompletionItemKind.Property;
    case "var":
    case "let":
    case "const":
      return CompletionItemKind.Variable;
    case "class":
      return CompletionItemKind.Class;
    case "keyword":
      return CompletionItemKind.Keyword;
    case "module":
      return CompletionItemKind.Module;
    case "enum":
      return CompletionItemKind.Enum;
    case "interface":
      return CompletionItemKind.Interface;
    default:
      return CompletionItemKind.Text;
  }
}

function uriToFileName(uri: string): string {
  if (uri.startsWith("file://")) {
    return decodeURIComponent(new URL(uri).pathname);
  }

  return uri;
}
