import { ts } from "ts-morph";

export type PushDiagnosticOptions = {
  category?: ts.DiagnosticCategory;
  code?: number;
};
