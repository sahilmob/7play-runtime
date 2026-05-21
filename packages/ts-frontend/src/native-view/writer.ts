import type { Node } from "ts-morph";

import type { SyntheticDeclarativeModule, SyntheticRangeMapping } from "./types";

export class SyntheticWriter {
  private chunks: string[] = [];
  private mappings: SyntheticRangeMapping[] = [];
  private offset = 0;

  append(text: string, sourceNode?: Node) {
    if (!text) {
      return;
    }

    const start = this.offset;
    this.chunks.push(text);
    this.offset += text.length;

    if (!sourceNode) {
      return;
    }

    this.mappings.push({
      syntheticStart: start,
      syntheticEnd: this.offset,
      sourceFile: sourceNode.getSourceFile(),
      sourceStart: sourceNode.getStart(),
      sourceLength: sourceNode.getWidth(),
    });
  }

  toModule(): SyntheticDeclarativeModule {
    return {
      text: this.chunks.join(""),
      mappings: this.mappings,
    };
  }
}
