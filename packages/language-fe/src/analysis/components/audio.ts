import { CallExpression, Node, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { getBaseTypeText, getCleanNodeName } from "@/lib/helpers";

const isBooleanLiteral = (node: Node) =>
  node.getKind() === ts.SyntaxKind.TrueKeyword || node.getKind() === ts.SyntaxKind.FalseKeyword;

export const analyzeAudio = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  // TODO: Validate that src is actually one of the provided
  //        Audio assets.

  const args = node.getArguments();

  if (args.length > 3 || args.length < 1) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid Audio component argument count in entity ${entityName}. Expected 1-3, got ${args.length}.`,
    );
    return;
  }

  const [srcArg] = args;

  if (!Node.isStringLiteral(srcArg)) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid Audio component src argument entity ${entityName}. Expected string, got ${getBaseTypeText(srcArg)}.`,
    );
    return;
  }

  let volume = 1;

  if (args.length > 1) {
    const [, volumeArg] = args;
    if (!Node.isNumericLiteral(volumeArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid Audio component volume argument entity ${entityName}. Expected number, got ${getBaseTypeText(volumeArg)}.`,
      );
      return;
    }

    volume = Number(volumeArg.getText());
  }

  let loop = false;
  if (args.length > 2) {
    const [, , loopArg] = args;
    if (!isBooleanLiteral(loopArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid Audio component loop argument entity ${entityName}. Expected boolean, got ${getBaseTypeText(loopArg)}.`,
      );
      return;
    }

    loop = Node.isFalseLiteral(loopArg) ? false : true;
  }

  analysis.componentsByEntityName.get(entityName)?.set("Audio", {
    loop,
    volume,
    src: getCleanNodeName(srcArg),
  });
};

export const analyzePositionalAudio = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  // TODO: Validate that src is actually one of the provided
  //        Audio assets.

  const args = node.getArguments();

  if (args.length > 4 || args.length < 2) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid PositionalAudio component argument count in entity ${entityName}. Expected 2-4, got ${args.length}.`,
    );
    return;
  }

  const [srcArg, refDistanceArg] = args;

  if (!Node.isStringLiteral(srcArg)) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid PositionalAudio component src argument entity ${entityName}. Expected string, got ${getBaseTypeText(srcArg)}.`,
    );
    return;
  }

  if (!Node.isNumericLiteral(refDistanceArg)) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid PositionalAudio component refDistance argument entity ${entityName}. Expected number, got ${getBaseTypeText(refDistanceArg)}.`,
    );
    return;
  }

  const refDistance = Number(refDistanceArg.getText());
  let volume = 1;

  if (args.length > 2) {
    const [, , volumeArg] = args;
    if (!Node.isNumericLiteral(volumeArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid PositionalAudio component volume argument entity ${entityName}. Expected number, got ${getBaseTypeText(volumeArg)}.`,
      );
      return;
    }

    volume = Number(volumeArg.getText());
  }

  let loop = false;
  if (args.length > 3) {
    const [, , , loopArg] = args;
    if (!isBooleanLiteral(loopArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid PositionalAudio component loop argument entity ${entityName}. Expected boolean, got ${getBaseTypeText(loopArg)}.`,
      );
      return;
    }

    loop = Node.isFalseLiteral(loopArg) ? false : true;
  }

  analysis.componentsByEntityName.get(entityName)?.set("PositionalAudio", {
    loop,
    volume,
    refDistance,
    src: getCleanNodeName(srcArg),
  });
};
