import type { GeneratorNames } from "./shared";
import { emitExpression, emitVectorAxisExpression } from "./expressions";
import type { LoweredComponent, LoweredEntityModel, LoweredExpression } from "@/lowered-model";

export function emitComponent(
  component: LoweredComponent,
  binding: string,
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  selfStoreBinding = binding,
): string {
  switch (component.kind) {
    case "animate": {
      const clip = component.options.get("clip")?.value;
      if (!clip) return "";
      return [
        `AnimationSelection.clip[${binding}] = __internRuntimeString(world, ${emitExpression(clip, entity, binding, bindingMap, names, new Map(), selfStoreBinding)});`,
        `addComponent(world, AnimationSelection, ${binding});`,
      ].join("\n");
    }
    case "model": {
      const model = component.options.get("model")?.value;
      if (!model) return "";
      return [
        `ModelRef.label[${binding}] = __internRuntimeString(world, ${emitExpression(model, entity, binding, bindingMap, names, new Map(), selfStoreBinding)});`,
        `addComponent(world, ModelRef, ${binding});`,
      ].join("\n");
    }
    case "tint": {
      const color = component.options.get("color")?.value;
      if (!color) return "";
      return [
        `Tint.color[${binding}] = __internRuntimeString(world, ${emitExpression(color, entity, binding, bindingMap, names, new Map(), selfStoreBinding)});`,
        `addComponent(world, Tint, ${binding});`,
      ].join("\n");
    }
    case "pos":
      return emitVectorAssignments(
        "Position",
        "pos",
        component,
        binding,
        entity,
        bindingMap,
        names,
        selfStoreBinding,
      );
    case "rotate":
      return emitVectorAssignments(
        "Rotation",
        "rotation",
        component,
        binding,
        entity,
        bindingMap,
        names,
        selfStoreBinding,
      );
    case "scale": {
      const scalar = component.options.get("scalar")?.value;
      const vector = component.options.get("vec3")?.value;
      if (scalar) {
        const value = emitExpression(
          scalar,
          entity,
          binding,
          bindingMap,
          names,
          new Map(),
          selfStoreBinding,
        );
        return [
          `Scale.x[${binding}] = ${value};`,
          `Scale.y[${binding}] = ${value};`,
          `Scale.z[${binding}] = ${value};`,
        ].join("\n");
      }
      if (vector) {
        return emitVectorAssignments(
          "Scale",
          "vec3",
          component,
          binding,
          entity,
          bindingMap,
          names,
          selfStoreBinding,
        );
      }
      return "";
    }
    case "visible": {
      const visible = component.options.get("visible")?.value;
      if (!visible) return "";
      return `RuntimeFlags.visible[${binding}] = ${emitExpression(visible, entity, binding, bindingMap, names, new Map(), selfStoreBinding)} ? 1 : 0;`;
    }
    case "raycastable":
      return `addComponent(world, Raycastable, ${binding});`;
    case "draggable": {
      const activeKey = entity.features.canonicalStateBindings.dragActive;
      const activeField = activeKey
        ? entity.stateFields.find((field) => field.name === activeKey)
        : undefined;
      return activeField
        ? `DragState.active[${binding}] = ${emitExpression(activeField.initializer, entity, binding, bindingMap, names, new Map(), selfStoreBinding)};`
        : "";
    }
    case "joystick": {
      const speed = component.options.get("speed")?.value;
      const emittedSpeed = speed
        ? emitExpression(speed, entity, binding, bindingMap, names, new Map(), selfStoreBinding)
        : "0";
      const lines = [
        `addComponent(world, JoystickControl, ${binding});`,
        `addComponent(world, JoystickState, ${binding});`,
        `JoystickControl.speed[${binding}] = ${emittedSpeed};`,
      ];
      const activeKey = entity.features.canonicalStateBindings.joystickActive;
      const activeField = activeKey
        ? entity.stateFields.find((field) => field.name === activeKey)
        : undefined;
      if (activeField) {
        lines.push(
          `JoystickState.active[${binding}] = ${emitExpression(activeField.initializer, entity, binding, bindingMap, names, new Map(), selfStoreBinding)};`,
        );
      }
      return lines.join("\n");
    }
    default:
      return "";
  }
}

export function emitVectorAssignments(
  store: "Position" | "Rotation" | "Scale",
  optionName: string,
  component: LoweredComponent,
  binding: string,
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  selfStoreBinding = binding,
): string {
  const vector = component.options.get(optionName)?.value;
  if (!vector) {
    return "";
  }
  const x = emitVectorAxisExpression(
    vector,
    "x",
    entity,
    binding,
    bindingMap,
    names,
    new Map(),
    selfStoreBinding,
  );
  const y = emitVectorAxisExpression(
    vector,
    "y",
    entity,
    binding,
    bindingMap,
    names,
    new Map(),
    selfStoreBinding,
  );
  const z = emitVectorAxisExpression(
    vector,
    "z",
    entity,
    binding,
    bindingMap,
    names,
    new Map(),
    selfStoreBinding,
  );
  return [
    `${store}.x[${binding}] = ${x};`,
    `${store}.y[${binding}] = ${y};`,
    `${store}.z[${binding}] = ${z};`,
  ].join("\n");
}

export function emitRenderOverrideInitBody(
  overrides: LoweredExpression,
  entity: LoweredEntityModel,
  names: GeneratorNames,
): string {
  return getRenderOverrideComponents(overrides)
    .map((component) => emitComponent(component, "__renderEntity", entity, new Map(), names))
    .filter(Boolean)
    .join("\n");
}

export function emitRenderOverrideUpdateBody(
  overrides: LoweredExpression,
  entity: LoweredEntityModel,
  names: GeneratorNames,
): string {
  return getRenderOverrideComponents(overrides)
    .map((component) => emitDynamicRenderOverride(component, entity, names))
    .filter(Boolean)
    .join("\n");
}

function getRenderOverrideComponents(overrides: LoweredExpression): LoweredComponent[] {
  if (overrides.kind !== "object-literal") {
    return [];
  }

  const components: LoweredComponent[] = [];

  for (const entry of overrides.entries) {
    if (entry.value.kind !== "object-literal") {
      continue;
    }

    components.push({
      kind: entry.key,
      options: new Map(
        entry.value.entries.map((option) => [
          option.key,
          { name: option.key, value: option.value },
        ]),
      ),
    });
  }

  return components;
}

function emitDynamicRenderOverride(
  component: LoweredComponent,
  entity: LoweredEntityModel,
  names: GeneratorNames,
): string {
  switch (component.kind) {
    case "pos":
      return emitVectorAssignments(
        "Position",
        "pos",
        component,
        "__renderEntity",
        entity,
        new Map(),
        names,
      );
    case "rotate":
      return emitVectorAssignments(
        "Rotation",
        "rotation",
        component,
        "__renderEntity",
        entity,
        new Map(),
        names,
      );
    case "scale": {
      const scalar = component.options.get("scalar")?.value;
      const vector = component.options.get("vec3")?.value;
      if (scalar) {
        const value = emitExpression(scalar, entity, "__renderEntity", new Map(), names);
        return [
          `Scale.x[__renderEntity] = ${value};`,
          `Scale.y[__renderEntity] = ${value};`,
          `Scale.z[__renderEntity] = ${value};`,
        ].join("\n");
      }
      if (vector) {
        return emitVectorAssignments(
          "Scale",
          "vec3",
          component,
          "__renderEntity",
          entity,
          new Map(),
          names,
        );
      }
      return "";
    }
    case "visible": {
      const visible = component.options.get("visible")?.value;
      return visible
        ? `RuntimeFlags.visible[__renderEntity] = ${emitExpression(visible, entity, "__renderEntity", new Map(), names)} ? 1 : 0;`
        : "";
    }
    case "tint": {
      const color = component.options.get("color")?.value;
      return color
        ? `Tint.color[__renderEntity] = __internRuntimeString(world, ${emitExpression(color, entity, "__renderEntity", new Map(), names)});`
        : "";
    }
    case "model": {
      const model = component.options.get("model")?.value;
      return model
        ? `ModelRef.label[__renderEntity] = __internRuntimeString(world, ${emitExpression(model, entity, "__renderEntity", new Map(), names)});`
        : "";
    }
    case "animate": {
      const clip = component.options.get("clip")?.value;
      return clip
        ? `AnimationSelection.clip[__renderEntity] = __internRuntimeString(world, ${emitExpression(clip, entity, "__renderEntity", new Map(), names)});`
        : "";
    }
    default:
      return "";
  }
}
