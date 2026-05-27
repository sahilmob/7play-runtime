import type { GeneratorNames } from "./shared";
import { emitEntityExpression, emitExpression, emitVectorAxisExpression } from "./expressions";
import type { LoweredComponent, LoweredEntityModel, LoweredExpression } from "@/lowered-model";

export function emitComponent(
  component: LoweredComponent,
  binding: string,
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  selfStoreBinding = binding,
): string {
  if (!component.builtin) {
    return "";
  }
  switch (component.kind) {
    case "space": {
      const screen = component.options.get("screen")?.value;
      const zIndex = component.options.get("zIndex")?.value;
      return [
        `addComponent(world, Space, ${binding});`,
        `addComponent(world, Overlay, ${binding});`,
        `Overlay.screen[${binding}] = ${
          screen
            ? `${emitExpression(screen, entity, binding, bindingMap, names, new Map(), selfStoreBinding)} ? 1 : 0`
            : "1"
        };`,
        `Overlay.zIndex[${binding}] = ${
          zIndex
            ? emitExpression(
                zIndex,
                entity,
                binding,
                bindingMap,
                names,
                new Map(),
                selfStoreBinding,
              )
            : "50"
        };`,
      ].join("\n");
    }
    case "size": {
      const width = component.options.get("width")?.value;
      const height = component.options.get("height")?.value;
      if (!width || !height) return "";
      return [
        `addComponent(world, Size, ${binding});`,
        `Size.width[${binding}] = ${emitExpression(width, entity, binding, bindingMap, names, new Map(), selfStoreBinding)};`,
        `Size.height[${binding}] = ${emitExpression(height, entity, binding, bindingMap, names, new Map(), selfStoreBinding)};`,
      ].join("\n");
    }
    case "anchor": {
      const x = component.options.get("x")?.value;
      const y = component.options.get("y")?.value;
      return [
        `addComponent(world, Anchor, ${binding});`,
        `Anchor.x[${binding}] = ${
          x
            ? emitExpression(x, entity, binding, bindingMap, names, new Map(), selfStoreBinding)
            : "0"
        };`,
        `Anchor.y[${binding}] = ${
          y
            ? emitExpression(y, entity, binding, bindingMap, names, new Map(), selfStoreBinding)
            : "0"
        };`,
      ].join("\n");
    }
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
    case "text": {
      const text = component.options.get("value")?.value;
      const color = component.options.get("color")?.value;
      const fontSize = component.options.get("fontSize")?.value;
      const align = component.options.get("align")?.value;
      if (!text) return "";
      const alignExpression = align
        ? `((${emitExpression(align, entity, binding, bindingMap, names, new Map(), selfStoreBinding)}) === "center" ? 1 : ((${emitExpression(align, entity, binding, bindingMap, names, new Map(), selfStoreBinding)}) === "right" ? 2 : 0))`
        : "0";
      return [
        `addComponent(world, Text, ${binding});`,
        `Text.text[${binding}] = __internRuntimeString(world, ${emitExpression(text, entity, binding, bindingMap, names, new Map(), selfStoreBinding)});`,
        `Text.color[${binding}] = __internRuntimeString(world, ${
          color
            ? emitExpression(color, entity, binding, bindingMap, names, new Map(), selfStoreBinding)
            : JSON.stringify("#ffffff")
        });`,
        `Text.fontSize[${binding}] = ${
          fontSize
            ? emitExpression(
                fontSize,
                entity,
                binding,
                bindingMap,
                names,
                new Map(),
                selfStoreBinding,
              )
            : "24"
        };`,
        `Text.align[${binding}] = ${alignExpression};`,
      ].join("\n");
    }
    case "follow": {
      const target = component.options.get("target")?.value;
      if (!target) return "";
      return [
        `addComponent(world, Follow, ${binding});`,
        `Follow.target[${binding}] = ${emitEntityExpression(target, entity, binding, bindingMap, names, new Map(), selfStoreBinding)};`,
      ].join("\n");
    }
    case "pathFollow": {
      const points = component.options.get("points")?.value;
      const speed = component.options.get("speed")?.value;
      const loop = component.options.get("loop")?.value;
      const orient = component.options.get("orient")?.value;
      const offset = component.options.get("offset")?.value;
      if (!points || !speed) return "";
      const orientExpression = orient
        ? `((${emitExpression(orient, entity, binding, bindingMap, names, new Map(), selfStoreBinding)}) === "tangent" ? 1 : 0)`
        : "1";
      const offsetX = offset
        ? emitVectorAxisExpression(
            offset,
            "x",
            entity,
            binding,
            bindingMap,
            names,
            new Map(),
            selfStoreBinding,
          )
        : "0";
      const offsetY = offset
        ? emitVectorAxisExpression(
            offset,
            "y",
            entity,
            binding,
            bindingMap,
            names,
            new Map(),
            selfStoreBinding,
          )
        : "0";
      const offsetZ = offset
        ? emitVectorAxisExpression(
            offset,
            "z",
            entity,
            binding,
            bindingMap,
            names,
            new Map(),
            selfStoreBinding,
          )
        : "0";
      return [
        `addComponent(world, PathFollow, ${binding});`,
        `PathFollow.pathId[${binding}] = __registerRuntimePath(${emitExpression(points, entity, binding, bindingMap, names, new Map(), selfStoreBinding)});`,
        `PathFollow.speed[${binding}] = ${emitExpression(speed, entity, binding, bindingMap, names, new Map(), selfStoreBinding)};`,
        `PathFollow.loop[${binding}] = ${
          loop
            ? `${emitExpression(loop, entity, binding, bindingMap, names, new Map(), selfStoreBinding)} ? 1 : 0`
            : "0"
        };`,
        `PathFollow.orient[${binding}] = ${orientExpression};`,
        `PathFollow.active[${binding}] = 0;`,
        `PathFollow.completed[${binding}] = 0;`,
        `PathFollow.distance[${binding}] = 0;`,
        `PathFollow.progress[${binding}] = 0;`,
        `PathFollow.segment[${binding}] = 0;`,
        `PathFollow.heading[${binding}] = 0;`,
        `PathFollow.offsetX[${binding}] = ${offsetX};`,
        `PathFollow.offsetY[${binding}] = ${offsetY};`,
        `PathFollow.offsetZ[${binding}] = ${offsetZ};`,
        `PathFollow.sampleX[${binding}] = Position.x[${binding}] ?? 0;`,
        `PathFollow.sampleY[${binding}] = Position.y[${binding}] ?? 0;`,
        `PathFollow.sampleZ[${binding}] = Position.z[${binding}] ?? 0;`,
      ].join("\n");
    }
    case "sprite": {
      const source = component.options.get("source")?.value;
      const align = component.options.get("align")?.value;
      const frameWidth = component.options.get("frameWidth")?.value;
      const frameHeight = component.options.get("frameHeight")?.value;
      const fps = component.options.get("fps")?.value;
      if (!source) return "";
      const alignExpression = align
        ? `((${emitExpression(align, entity, binding, bindingMap, names, new Map(), selfStoreBinding)}) === "ground" ? 0 : ((${emitExpression(align, entity, binding, bindingMap, names, new Map(), selfStoreBinding)}) === "vertical" ? 1 : -1))`
        : "-1";
      return [
        `addComponent(world, Sprite, ${binding});`,
        `Sprite.source[${binding}] = __internRuntimeString(world, ${emitExpression(source, entity, binding, bindingMap, names, new Map(), selfStoreBinding)});`,
        `Sprite.align[${binding}] = ${alignExpression};`,
        `Sprite.frameWidth[${binding}] = ${
          frameWidth
            ? emitExpression(
                frameWidth,
                entity,
                binding,
                bindingMap,
                names,
                new Map(),
                selfStoreBinding,
              )
            : "0"
        };`,
        `Sprite.frameHeight[${binding}] = ${
          frameHeight
            ? emitExpression(
                frameHeight,
                entity,
                binding,
                bindingMap,
                names,
                new Map(),
                selfStoreBinding,
              )
            : "0"
        };`,
        `Sprite.fps[${binding}] = ${
          fps
            ? emitExpression(fps, entity, binding, bindingMap, names, new Map(), selfStoreBinding)
            : "0"
        };`,
      ].join("\n");
    }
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
      const followPointer = component.options.get("followPointer")?.value;
      const lines: string[] = [];
      if (activeField) {
        lines.push(
          `DragState.active[${binding}] = ${emitExpression(activeField.initializer, entity, binding, bindingMap, names, new Map(), selfStoreBinding)};`,
        );
      }
      if (followPointer) {
        lines.push(
          `if (${emitExpression(followPointer, entity, binding, bindingMap, names, new Map(), selfStoreBinding)}) { addComponent(world, DragFollowPointer, ${binding}); }`,
        );
      }
      return lines.join("\n");
    }
    case "joystick": {
      const speed = component.options.get("speed")?.value;
      const emittedSpeed = speed
        ? emitExpression(speed, entity, binding, bindingMap, names, new Map(), selfStoreBinding)
        : "0";
      const lines = [
        `addComponent(world, JoystickControl, ${binding});`,
        `addComponent(world, JoystickMotion, ${binding});`,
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
      builtin: true,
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
