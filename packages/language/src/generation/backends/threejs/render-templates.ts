import {
  isBooleanStateBinding,
  isProgram3D,
  isScalarStateBinding,
  isStringStateBinding,
  type Component,
  type Entity,
  type Prefab3D,
} from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import type { ThreeJsGenerationCtx, ThreeJsGenerationState } from "./shared";
import { generateComponent, buildDynamicComponentUpdateBody } from "./components";
import { resolveCanonicalNumericStateStorage } from "./state";
import { buildEntityInstantiation } from "./entity-instantiation";

type RenderTargetKind = "prefab" | "entity";

export function ensureRenderTemplateDeclaration(
  targetKind: RenderTargetKind,
  targetName: string,
  ctx: ThreeJsGenerationCtx,
  state: ThreeJsGenerationState,
): { functionName: string; templateKey: string } {
  const templateKey = `${targetKind}:${targetName}`;
  const functionName = getRenderTemplateFunctionName(targetKind, targetName);
  if (state.renderTemplateKeys.has(templateKey)) {
    return { functionName, templateKey };
  }

  state.renderTemplateKeys.add(templateKey);
  state.renderTemplateDeclarations.push(
    generateRenderTemplateDeclaration(targetKind, targetName, functionName, ctx),
  );
  return { functionName, templateKey };
}

function generateRenderTemplateDeclaration(
  targetKind: RenderTargetKind,
  targetName: string,
  functionName: string,
  ctx: ThreeJsGenerationCtx,
): string {
  const target = resolveRenderEntityTarget(targetKind, targetName, ctx);
  if (!target) {
    return `const ${functionName} = (__renderParent) => __createRuntimeEntity(new Group(), __renderParent);`;
  }

  const staticCtx = createRenderTemplateCtx(targetKind, targetName, target, ctx);
  const hoistedStateDeclarations = buildRenderTemplateStateDeclarations(target, staticCtx);
  const inlineDeclarationInvocations: string[] = [];
  const inlineRegistrations: string[] = [];
  const body = buildEntityInstantiation(target, staticCtx, "__renderRoot", "__renderParent", {
    createChildCtx: (child, childCtx) => ({ ...childCtx, entity: child }),
    governedOverlapFlags: new Set<string>(),
    includeDeclarationSystems: true,
    registrations: {
      declarationInvocation: (line) => inlineDeclarationInvocations.push(line),
      dragBooleanFlag: (line) => inlineRegistrations.push(line),
      dragHandlers: (line) => inlineRegistrations.push(line),
      overlapLifecycle: (line) => inlineRegistrations.push(line),
      touchBlock: (line) => inlineRegistrations.push(line),
      touchHandler: (line) => inlineRegistrations.push(line),
      updateHandler: (line) => inlineRegistrations.push(line),
    },
    resolveChildBinding: (child, childCtx) =>
      childCtx.resolvedEntityBindings?.get(child) ?? `${childCtx.currentEntityBinding}_child`,
  });
  const functionBody = [body, ...inlineRegistrations, ...inlineDeclarationInvocations]
    .filter(Boolean)
    .join("\n");
  const functionDeclaration = `const ${functionName} = (__renderParent) => {\n${indentBlock(functionBody)}\n  return __renderRoot;\n};`;
  return hoistedStateDeclarations
    ? `${hoistedStateDeclarations}\n\n${functionDeclaration}`
    : functionDeclaration;
}

function createRenderTemplateCtx(
  targetKind: RenderTargetKind,
  targetName: string,
  target: Entity,
  ctx: ThreeJsGenerationCtx,
): ThreeJsGenerationCtx {
  const resolvedEntityBindings = new WeakMap<Entity, string>();
  const resolvedStateBindings = new WeakMap<Entity, string>();
  const resolvedStateStringsBindings = new WeakMap<Entity, string>();
  const predeclaredNumericStateBindings = new WeakSet<Entity>();
  const predeclaredStringStateBindings = new WeakSet<Entity>();
  assignRenderTemplateBindings(
    target,
    "__renderRoot",
    `__renderState_${targetKind}_${sanitizeRenderTemplateName(targetName)}`,
    `__renderStateStrings_${targetKind}_${sanitizeRenderTemplateName(targetName)}`,
    resolvedEntityBindings,
    resolvedStateBindings,
    resolvedStateStringsBindings,
    predeclaredNumericStateBindings,
    predeclaredStringStateBindings,
  );

  return {
    ...ctx,
    entity: target,
    currentRenderStatementId: { value: 0 },
    currentEntityBinding: undefined,
    currentStateBinding: undefined,
    currentStateStringsBinding: undefined,
    localBindings: new Map(),
    repeatLocalBindings: [],
    loweredEntity: ctx.loweredProgram?.entities.get(target),
    resolvedEntityBindings,
    resolvedStateBindings,
    resolvedStateStringsBindings,
    predeclaredNumericStateBindings,
    predeclaredStringStateBindings,
  };
}

function buildRenderTemplateStateDeclarations(entity: Entity, ctx: ThreeJsGenerationCtx): string {
  const lines: string[] = [];
  collectRenderTemplateStateDeclarations(entity, ctx, lines);
  return lines.join("\n");
}

function collectRenderTemplateStateDeclarations(
  entity: Entity,
  ctx: ThreeJsGenerationCtx,
  lines: string[],
): void {
  const numericBindings = (entity.states ?? []).filter(
    (state) => isScalarStateBinding(state) || isBooleanStateBinding(state),
  );
  const generatedBindings = numericBindings.filter(
    (state) => !stateIsCanonical(entity, state.name, ctx),
  );
  const numericStateBinding = ctx.resolvedStateBindings?.get(entity);
  if (numericStateBinding && generatedBindings.length > 0) {
    lines.push(
      `const ${numericStateBinding} = createStoreComponent({ ${generatedBindings
        .map((state) =>
          isBooleanStateBinding(state) ? `${state.name}: "ui8"` : `${state.name}: "f32"`,
        )
        .join(", ")} });`,
    );
  }

  const stringBindings = (entity.states ?? []).filter(isStringStateBinding);
  const stringStateBinding = ctx.resolvedStateStringsBindings?.get(entity);
  if (stringStateBinding && stringBindings.length > 0) {
    lines.push(
      `const ${stringStateBinding} = createStoreComponent({ ${stringBindings
        .map((state) => `${state.name}: "ui32"`)
        .join(", ")} });`,
    );
  }

  for (const child of entity.children ?? []) {
    collectRenderTemplateStateDeclarations(child, ctx, lines);
  }
}

function stateIsCanonical(entity: Entity, member: string, ctx: ThreeJsGenerationCtx): boolean {
  return resolveCanonicalNumericStateStorage(entity, member, ctx) !== undefined;
}

function assignRenderTemplateBindings(
  entity: Entity,
  entityBinding: string,
  stateBinding: string,
  stateStringsBinding: string,
  resolvedEntityBindings: WeakMap<Entity, string>,
  resolvedStateBindings: WeakMap<Entity, string>,
  resolvedStateStringsBindings: WeakMap<Entity, string>,
  predeclaredNumericStateBindings: WeakSet<Entity>,
  predeclaredStringStateBindings: WeakSet<Entity>,
): void {
  resolvedEntityBindings.set(entity, entityBinding);
  resolvedStateBindings.set(entity, stateBinding);
  resolvedStateStringsBindings.set(entity, stateStringsBinding);
  predeclaredNumericStateBindings.add(entity);
  predeclaredStringStateBindings.add(entity);

  for (const child of entity.children ?? []) {
    const suffix = sanitizeRenderTemplateName(child.name ?? "child");
    assignRenderTemplateBindings(
      child,
      `${entityBinding}_${suffix}`,
      `${stateBinding}_${suffix}`,
      `${stateStringsBinding}_${suffix}`,
      resolvedEntityBindings,
      resolvedStateBindings,
      resolvedStateStringsBindings,
      predeclaredNumericStateBindings,
      predeclaredStringStateBindings,
    );
  }
}

export function buildRenderOverrideInitBody(
  components: readonly Component[] | undefined,
  ctx: ThreeJsGenerationCtx,
  binding = "__renderEntity",
): string {
  const lines: string[] = [];
  for (const component of components ?? []) {
    const generated = generateComponent(binding, component, ctx);
    if (generated) {
      lines.push(generated);
    }
  }
  return lines.join("\n");
}

export function buildRenderOverrideUpdateBody(
  components: readonly Component[] | undefined,
  ctx: ThreeJsGenerationCtx,
  binding = "__renderEntity",
): string {
  const lines: string[] = [];
  for (const component of components ?? []) {
    const generated = buildDynamicComponentUpdateBody(binding, component, ctx);
    if (generated) {
      lines.push(generated);
    }
  }
  return lines.join("\n");
}

function resolveRenderEntityTarget(
  targetKind: RenderTargetKind,
  targetName: string,
  ctx: ThreeJsGenerationCtx,
): Entity | Prefab3D | undefined {
  const program = ctx.loweredProgram?.program;
  if (!program || !isProgram3D(program)) {
    return undefined;
  }
  if (targetKind === "prefab") {
    return program.prefabs?.items.find((prefab) => prefab.name === targetName);
  }
  if (targetName === "root") {
    return program.root;
  }
  return ctx.loweredProgram?.namedEntities.find((entity) => entity.name === targetName);
}

function getRenderTemplateFunctionName(targetKind: RenderTargetKind, targetName: string): string {
  return `__renderTemplate_${targetKind}_${sanitizeRenderTemplateName(targetName)}`;
}

function sanitizeRenderTemplateName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, "_");
}
