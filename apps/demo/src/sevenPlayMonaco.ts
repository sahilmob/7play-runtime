type MonacoInstance = Parameters<NonNullable<import("@monaco-editor/react").OnMount>>[1];

const SEVEN_PLAY_KEYWORDS = [
  "const",
  "if",
  "else",
  "for",
  "of",
  "while",
  "true",
  "false",
  "return",
  "systems",
  "events",
  "state",
  "components",
  "children",
  "models",
  "sounds",
  "sprites",
  "prefabs",
  "config",
  "tutorials",
];

let registeredLanguageId: string | null = null;

export function ensureSevenPlayMonacoLanguage(monaco: MonacoInstance, languageId: string) {
  if (registeredLanguageId === languageId) {
    return;
  }

  monaco.languages.register({ id: languageId });
  monaco.languages.setLanguageConfiguration(languageId, {
    comments: {
      lineComment: "//",
      blockComment: ["/*", "*/"],
    },
    autoClosingPairs: [
      { open: "{", close: "}" },
      { open: "[", close: "]" },
      { open: "(", close: ")" },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
      { open: "`", close: "`" },
    ],
    surroundingPairs: [
      { open: "{", close: "}" },
      { open: "[", close: "]" },
      { open: "(", close: ")" },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
      { open: "`", close: "`" },
    ],
    brackets: [
      ["{", "}"],
      ["[", "]"],
      ["(", ")"],
    ],
  });
  monaco.languages.setMonarchTokensProvider(languageId, {
    keywords: SEVEN_PLAY_KEYWORDS,
    tokenizer: {
      root: [
        [/\/\/.*$/, "comment"],
        [/\/\*/, "comment", "@comment"],
        [/[{}()[\]]/, "@brackets"],
        [/[;,.]/, "delimiter"],
        [/\b\d+(?:\.\d+)?\b/, "number"],
        [/"([^"\\]|\\.)*$/, "string.invalid"],
        [/'([^'\\]|\\.)*$/, "string.invalid"],
        [/`([^`\\]|\\.)*$/, "string.invalid"],
        [/"/, "string", "@string_double"],
        [/'/, "string", "@string_single"],
        [/`/, "string", "@string_backtick"],
        [
          /[a-zA-Z_$][\w$]*/,
          {
            cases: {
              "@keywords": "keyword",
              "@default": "identifier",
            },
          },
        ],
        [/[+\-*/%=&|!<>?:]+/, "operator"],
      ],
      comment: [
        [/[^/*]+/, "comment"],
        [/\*\//, "comment", "@pop"],
        [/[/*]/, "comment"],
      ],
      string_double: [
        [/[^\\"]+/, "string"],
        [/\\./, "string.escape"],
        [/"/, "string", "@pop"],
      ],
      string_single: [
        [/[^\\']+/, "string"],
        [/\\./, "string.escape"],
        [/'/, "string", "@pop"],
      ],
      string_backtick: [
        [/[^\\`$]+/, "string"],
        [/\$\{/, { token: "delimiter.bracket", next: "@root" }],
        [/\\./, "string.escape"],
        [/`/, "string", "@pop"],
      ],
    },
  });

  registeredLanguageId = languageId;
}
