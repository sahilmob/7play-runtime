import { Project, ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { RUNTIME_TYPES_FILE_NAME } from "@/lib/constants";

describe("analysis/components/audio", () => {
  let analysis: ReturnType<typeof createAnalysis>;

  beforeEach(() => {
    analysis = createAnalysis();
  });

  it("should collect audio component values with default optional args", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "music": [Audio("theme")],
          "speaker": [PositionalAudio("beep", 3)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("music")?.get("Audio")).toEqual({
      src: "theme",
      volume: 1,
      loop: false,
    });
    expect(analysis.componentsByEntityName.get("speaker")?.get("PositionalAudio")).toEqual({
      src: "beep",
      refDistance: 3,
      volume: 1,
      loop: false,
    });
  });

  it("should collect audio component values with optional args", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "music": [Audio("theme", 0.5, true)],
          "speaker": [PositionalAudio("beep", 4, 0.25, true)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("music")?.get("Audio")).toEqual({
      src: "theme",
      volume: 0.5,
      loop: true,
    });
    expect(analysis.componentsByEntityName.get("speaker")?.get("PositionalAudio")).toEqual({
      src: "beep",
      refDistance: 4,
      volume: 0.25,
      loop: true,
    });
  });

  it("should report invalid audio component argument counts", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "music": [Audio()],
          "speaker": [PositionalAudio("beep")],
          "speaker2": [PositionalAudio("beep", 4, 0.25, true, 1)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(3);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Invalid Audio component argument count in entity music. Expected 1-3, got 0.",
    );
    expect(analysis.diagnostics[1].messageText).toEqual(
      "Invalid PositionalAudio component argument count in entity speaker. Expected 2-4, got 1.",
    );
    expect(analysis.diagnostics[2].messageText).toEqual(
      "Invalid PositionalAudio component argument count in entity speaker2. Expected 2-4, got 5.",
    );
  });

  it("should report invalid positional audio argument types", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "speaker1": [PositionalAudio(1, 3)],
          "speaker2": [PositionalAudio("beep", "3")],
          "speaker3": [PositionalAudio("beep", 3, "0.5")],
          "speaker4": [PositionalAudio("beep", 3, 0.5, 1)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(4);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Invalid PositionalAudio component src argument entity speaker1. Expected string, got number.",
    );
    expect(analysis.diagnostics[1].messageText).toEqual(
      "Invalid PositionalAudio component refDistance argument entity speaker2. Expected number, got string.",
    );
    expect(analysis.diagnostics[2].messageText).toEqual(
      "Invalid PositionalAudio component volume argument entity speaker3. Expected number, got string.",
    );
    expect(analysis.diagnostics[3].messageText).toEqual(
      "Invalid PositionalAudio component loop argument entity speaker4. Expected boolean, got number.",
    );
  });

  it("should typecheck optional audio component factory args", () => {
    const project = new Project({
      compilerOptions: {
        lib: ["lib.es2022.d.ts"],
      },
      skipAddingFilesFromTsConfig: true,
    });
    project.createSourceFile(RUNTIME_TYPES_FILE_NAME, rawRuntimeTypes, {
      overwrite: true,
    });
    project.resolveSourceFileDependencies();

    const sourceFile = project.createSourceFile(
      "typecheck.ts",
      `
        Audio("theme");
        Audio("theme", 0.5);
        Audio("theme", 0.5, true);
        PositionalAudio("beep", 3);
        PositionalAudio("beep", 3, 0.25);
        PositionalAudio("beep", 3, 0.25, true);
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    const diagnostics = sourceFile.getPreEmitDiagnostics();

    expect(diagnostics.map((diagnostic) => diagnostic.getMessageText())).toEqual([]);
  });
});
