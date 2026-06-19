import { CallExpression, Node, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { getBaseTypeText, isBooleanLiteral } from "@/lib/helpers";

// TODO: Validate that each identifier that each relationship
// points to does exist

export const analyzeCarriedBy = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  const args = node.getArguments();
  if (args.length < 1 || args.length > 4) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid CarriedBy component argument count in entity ${entityName}. Expected 1-4, got ${args.length}.`,
    );
    return;
  }

  const [carrierArg] = args;

  if (!Node.isIdentifier(carrierArg)) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid CarriedBy component carrier type in entity ${entityName}. Expected entity id (identifier), got ${getBaseTypeText(carrierArg)}.`,
    );

    return;
  }

  let offsetX = 0;
  let offsetY = 0;
  let offsetZ = 0;

  if (args.length > 1) {
    const [, offsetXArg] = args;

    if (!Node.isNumericLiteral(offsetXArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid CarriedBy component offsetX argument entity ${entityName}. Expected number, got ${getBaseTypeText(offsetXArg)}.`,
      );
      return;
    }
    offsetX = Number(offsetXArg.getText());
  }

  if (args.length > 2) {
    const [, , offsetYArg] = args;

    if (!Node.isNumericLiteral(offsetYArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid CarriedBy component offsetY argument entity ${entityName}. Expected number, got ${getBaseTypeText(offsetYArg)}.`,
      );
      return;
    }
    offsetY = Number(offsetYArg.getText());
  }

  if (args.length > 3) {
    const [, , , offsetZArg] = args;

    if (!Node.isNumericLiteral(offsetZArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid CarriedBy component offsetZ argument entity ${entityName}. Expected number, got ${getBaseTypeText(offsetZArg)}.`,
      );
      return;
    }
    offsetZ = Number(offsetZArg.getText());
  }

  analysis.componentsByEntityName.get(entityName)?.set("CarriedBy", {
    carrier: carrierArg.getText(),
    offsetX,
    offsetY,
    offsetZ,
  });
};

export const analyzeCarrying = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  const args = node.getArguments();
  if (args.length !== 1) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid Carrying component argument count in entity ${entityName}. Expected 1, got ${args.length}.`,
    );
    return;
  }

  const [carriedArg] = args;

  if (!Node.isArrayLiteralExpression(carriedArg)) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid Carrying component carried argument type in entity ${entityName}. Expected array of entity ids, got ${getBaseTypeText(carriedArg)}.`,
    );
    return;
  }

  for (const c of carriedArg.getElements()) {
    if (!Node.isIdentifier(c)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid Carrying component carried item type in entity ${entityName}. Expected entity id (identifier), got ${getBaseTypeText(c)}.`,
      );
      return;
    }
  }

  analysis.componentsByEntityName.get(entityName)?.set("Carrying", {
    carried: carriedArg.getElements().map((e) => e.getText()),
  });
};

export const analyzeFollowsPath = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  const args = node.getArguments();
  if (args.length < 2 || args.length > 4) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid FollowsPath component argument count in entity ${entityName}. Expected 2-4, got ${args.length}.`,
    );
    return;
  }

  const [pathIdArg] = args;

  if (!Node.isNumericLiteral(pathIdArg) && !Node.isIdentifier(pathIdArg)) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid FollowsPath component path type in entity ${entityName}. Expected path id (number or identifier), got ${getBaseTypeText(pathIdArg)}.`,
    );

    return;
  }

  let speed = 0;
  let orientToPath = false;
  let lookAhead = 0;

  if (args.length > 1) {
    const [, speedArg] = args;

    if (!Node.isNumericLiteral(speedArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid FollowsPath component speed argument entity ${entityName}. Expected number, got ${getBaseTypeText(speedArg)}.`,
      );
      return;
    }

    speed = Number(speedArg.getText());
  }

  if (args.length > 2) {
    const [, , orientToPathArg] = args;

    if (!isBooleanLiteral(orientToPathArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid FollowsPath component orientToPath argument entity ${entityName}. Expected boolean, got ${getBaseTypeText(orientToPathArg)}.`,
      );
      return;
    }

    orientToPath = Node.isFalseLiteral(orientToPathArg) ? false : true;
  }

  if (args.length > 3) {
    const [, , , lookAheadArg] = args;

    if (!Node.isNumericLiteral(lookAheadArg)) {
      pushDiagnostic(
        analysis,
        node,
        `Invalid FollowsPath component lookAhead argument entity ${entityName}. Expected number, got ${getBaseTypeText(lookAheadArg)}.`,
      );
      return;
    }

    lookAhead = Number(lookAheadArg.getText());
  }

  analysis.componentsByEntityName.get(entityName)?.set("FollowsPath", {
    pathId: Node.isNumericLiteral(pathIdArg) ? Number(pathIdArg.getText()) : pathIdArg.getText(),
    speed: speed,
    orientToPath: orientToPath,
    lookAhead: lookAhead,
  });
};

export const analyzeOccupies = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  const args = node.getArguments();
  if (args.length !== 1) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid Occupies component argument count in entity ${entityName}. Expected 1, got ${args.length}.`,
    );
    return;
  }

  const [occupiedArg] = args;

  if (!Node.isIdentifier(occupiedArg)) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid Occupies component Occupied argument type in entity ${entityName}. Expected entity id (identifier), got ${getBaseTypeText(occupiedArg)}.`,
    );
    return;
  }

  analysis.componentsByEntityName.get(entityName)?.set("Occupies", {
    occupied: occupiedArg.getText(),
  });
};
