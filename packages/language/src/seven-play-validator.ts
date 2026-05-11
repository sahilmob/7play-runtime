export { registerCoreValidationChecks } from "@/core/validation/register-validation";
export { registerTwoDValidationChecks } from "@/two-d/validation/register-validation";

// Backward-compatible alias for existing callers that target the authored 2D language.
export { registerTwoDValidationChecks as registerValidationChecks } from "@/two-d/validation/register-validation";
