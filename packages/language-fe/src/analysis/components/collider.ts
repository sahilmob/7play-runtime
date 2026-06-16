import { CallExpression, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";

export const analyzeBoxCollider = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  let width: number;
  let height: number;
  let depth: number;
  let i = 0;
  const args = node.getArguments();

  if (args.length !== 3) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid BoxCollider component argument count in entity ${entityName}. Expected 3, got ${args.length}.`,
    );
    return;
  }

  for (const a of args) {
    const text = a.getText();
    const actualType = a.getType().getBaseTypeOfLiteralType().getText(a);

    if (actualType !== "number") {
      pushDiagnostic(
        analysis,
        a,
        `Invalid BoxCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    const number = Number(a.getText());

    if (isNaN(number) || number === undefined) {
      pushDiagnostic(
        analysis,
        a,
        `Invalid BoxCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    if (i === 0) {
      width = number;
    } else if (i === 1) {
      height = number;
    } else {
      depth = number;
    }

    i++;
  }
  analysis.componentsByEntityName.get(entityName)?.set("BoxCollider", {
    width: width!,
    height: height!,
    depth: depth!,
  });
};

export const analyzeCapsuleCollider = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  let radius: number;
  let length: number;
  let i = 0;
  const args = node.getArguments();

  if (args.length !== 2) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid CapsuleCollider component argument count in entity ${entityName}. Expected 2, got ${args.length}.`,
    );
    return;
  }

  for (const a of args) {
    const text = a.getText();
    const actualType = a.getType().getBaseTypeOfLiteralType().getText(a);

    if (actualType !== "number") {
      pushDiagnostic(
        analysis,
        a,
        `Invalid CapsuleCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    const number = Number(a.getText());

    if (isNaN(number) || number === undefined) {
      pushDiagnostic(
        analysis,
        a,
        `Invalid CapsuleCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    if (i === 0) {
      radius = number;
    } else {
      length = number;
    }

    i++;
  }
  analysis.componentsByEntityName.get(entityName)?.set("CapsuleCollider", {
    radius: radius!,
    length: length!,
  });
};

export const analyzeCylinderCollider = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  let radius: number;
  let height: number;
  let i = 0;
  const args = node.getArguments();

  if (args.length !== 2) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid CylinderCollider component argument count in entity ${entityName}. Expected 2, got ${args.length}.`,
    );
    return;
  }

  for (const a of args) {
    const text = a.getText();
    const actualType = a.getType().getBaseTypeOfLiteralType().getText(a);

    if (actualType !== "number") {
      pushDiagnostic(
        analysis,
        a,
        `Invalid CylinderCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    const number = Number(a.getText());

    if (isNaN(number) || number === undefined) {
      pushDiagnostic(
        analysis,
        a,
        `Invalid CylinderCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    if (i === 0) {
      radius = number;
    } else {
      height = number;
    }

    i++;
  }
  analysis.componentsByEntityName.get(entityName)?.set("CylinderCollider", {
    radius: radius!,
    height: height!,
  });
};

export const analyzeSphereCollider = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  let radius: number;
  let i = 0;
  const args = node.getArguments();

  if (args.length !== 1) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid SphereCollider component argument count in entity ${entityName}. Expected 1, got ${args.length}.`,
    );
    return;
  }

  for (const a of args) {
    const text = a.getText();
    const actualType = a.getType().getBaseTypeOfLiteralType().getText(a);

    if (actualType !== "number") {
      pushDiagnostic(
        analysis,
        a,
        `Invalid SphereCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    const number = Number(a.getText());

    if (isNaN(number) || number === undefined) {
      pushDiagnostic(
        analysis,
        a,
        `Invalid SphereCollider component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    if (i === 0) {
      radius = number;
    }

    i++;
  }
  analysis.componentsByEntityName.get(entityName)?.set("SphereCollider", {
    radius: radius!,
  });
};
