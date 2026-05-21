import type { ts } from "ts-morph";

import type { RemappedTextSpan, SyntheticRangeMapping } from "./types";

export const findBestSyntheticMapping = (
  mappings: SyntheticRangeMapping[],
  syntheticOffset: number,
) =>
  mappings
    .filter(
      (candidate) =>
        syntheticOffset >= candidate.syntheticStart && syntheticOffset <= candidate.syntheticEnd,
    )
    .sort((left, right) => {
      const leftWidth = left.syntheticEnd - left.syntheticStart;
      const rightWidth = right.syntheticEnd - right.syntheticStart;
      return leftWidth - rightWidth;
    })[0];

export const findBestSourceMapping = (
  mappings: SyntheticRangeMapping[],
  sourceOffset: number,
  sourceFilePath?: string,
) =>
  mappings
    .filter((candidate) => {
      const withinFile =
        sourceFilePath == null || candidate.sourceFile.getFilePath() === sourceFilePath;
      const sourceEnd = candidate.sourceStart + candidate.sourceLength;
      return withinFile && sourceOffset >= candidate.sourceStart && sourceOffset <= sourceEnd;
    })
    .sort((left, right) => left.sourceLength - right.sourceLength)[0];

export const mapSourceOffsetToSyntheticOffset = (
  mappings: SyntheticRangeMapping[],
  sourceOffset: number,
  sourceFilePath?: string,
): number | null => {
  const mapping = findBestSourceMapping(mappings, sourceOffset, sourceFilePath);
  if (!mapping) {
    return null;
  }

  const sourceDelta = sourceOffset - mapping.sourceStart;
  const syntheticLength = mapping.syntheticEnd - mapping.syntheticStart;

  if (mapping.sourceLength === syntheticLength) {
    return mapping.syntheticStart + sourceDelta;
  }

  if (sourceDelta === 0) {
    return mapping.syntheticStart;
  }

  if (sourceDelta === mapping.sourceLength) {
    return mapping.syntheticEnd;
  }

  return null;
};

export const remapSyntheticTextSpan = (
  mappings: SyntheticRangeMapping[],
  syntheticStart: number,
  syntheticLength: number,
): RemappedTextSpan | null => {
  const startMapping = findBestSyntheticMapping(mappings, syntheticStart);
  if (!startMapping) {
    return null;
  }

  const sourceStart = remapSyntheticOffsetWithinMapping(startMapping, syntheticStart);
  if (sourceStart == null) {
    return null;
  }

  if (syntheticLength === 0) {
    return { start: sourceStart, length: 0 };
  }

  const endOffset = syntheticStart + syntheticLength;
  const endMapping = findBestSyntheticMapping(mappings, Math.max(syntheticStart, endOffset));
  if (!endMapping) {
    return null;
  }

  const sourceEnd = remapSyntheticOffsetWithinMapping(endMapping, endOffset);
  if (sourceEnd == null) {
    return null;
  }

  return {
    start: sourceStart,
    length: Math.max(0, sourceEnd - sourceStart),
  };
};

export const remapSyntheticDiagnostic = (
  diagnostic: ts.Diagnostic,
  mappings: SyntheticRangeMapping[],
): ts.Diagnostic => {
  const start = diagnostic.start ?? 0;
  const mapping = findBestSyntheticMapping(mappings, start);

  if (!mapping) {
    return diagnostic;
  }

  return {
    ...diagnostic,
    file: mapping.sourceFile.compilerNode,
    start: mapping.sourceStart,
    length: mapping.sourceLength,
  };
};

export const remapSyntheticDiagnostics = (
  diagnostics: ts.Diagnostic[],
  mappings: SyntheticRangeMapping[],
) => diagnostics.map((diagnostic) => remapSyntheticDiagnostic(diagnostic, mappings));

const remapSyntheticOffsetWithinMapping = (
  mapping: SyntheticRangeMapping,
  syntheticOffset: number,
): number | null => {
  const syntheticLength = mapping.syntheticEnd - mapping.syntheticStart;
  const syntheticDelta = syntheticOffset - mapping.syntheticStart;

  if (mapping.sourceLength === syntheticLength) {
    return mapping.sourceStart + syntheticDelta;
  }

  if (syntheticDelta === 0) {
    return mapping.sourceStart;
  }

  if (syntheticDelta === syntheticLength) {
    return mapping.sourceStart + mapping.sourceLength;
  }

  return null;
};
