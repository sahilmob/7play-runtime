import { isProgram3D, type Config, type ModelAsset, type Program } from "@/generated/ast";
import { generateEntity } from "@/generation/backends/playcanvas/entities";
import {
  APP_BINDING,
  CAMERA_BINDING,
  CANVAS_BINDING,
  DT_BINDING,
  MASTER_VOLUME_BINDING,
  MODEL_ASSET_BINDING,
  SOUND_ASSET_BINDING,
  SOUND_CONTROLLERS_BINDING,
  TIME_BINDING,
  getStateBinding,
} from "@/generation/backends/playcanvas/shared";
import { generateSounds } from "@/generation/backends/playcanvas/sounds";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { stringify } from "@/lib/helpers";

export const playcanvasBackend: GenerationBackend = {
  kind: "playcanvas",
  generateProgram(program: Program, _args: GenerateArgs): string {
    if (!isProgram3D(program)) {
      throw new Error("The playcanvas backend only supports Program3D.");
    }

    return [
      generateBootstrapSource(program.config),
      `void (async () => {`,
      indentBlock(
        [
          generateSceneDefaultsSource(program.config),
          generateModelAssetsSource(program.models?.items ?? []),
          generateSounds(program.sounds),
          generateEntity({
            entity: program.root,
            parentBinding: `${APP_BINDING}.root`,
            localBindings: new Map(),
            stateBinding: getStateBinding(program.root),
          }),
        ]
          .filter(Boolean)
          .join("\n"),
      ),
      `})().catch((error) => {`,
      `  console.error(error);`,
      `});`,
    ].join("\n");
  },
};

function generateBootstrapSource(config?: Config): string {
  return `
import * as pc from "playcanvas";

const ${CANVAS_BINDING} = document.createElement("canvas");
document.body.style.margin = "0";
document.body.appendChild(${CANVAS_BINDING});

const ${APP_BINDING} = new pc.Application(${CANVAS_BINDING});
${APP_BINDING}.start();
${APP_BINDING}.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
${APP_BINDING}.setCanvasResolution(pc.RESOLUTION_AUTO);
window.addEventListener("resize", () => ${APP_BINDING}.resizeCanvas());

let ${DT_BINDING} = 0;
let ${TIME_BINDING} = 0;
${APP_BINDING}.on("update", (dt) => {
  ${DT_BINDING} = dt;
  ${TIME_BINDING} += dt;
});

let ${MASTER_VOLUME_BINDING} = 1;
const ${SOUND_CONTROLLERS_BINDING} = new Set();
const ${SOUND_ASSET_BINDING} = {};
let ${CAMERA_BINDING};

const __addVec3 = (left, right) => new pc.Vec3(left.x + right.x, left.y + right.y, left.z + right.z);
const __screenToCanvasPoint = (event) => {
  const rect = ${CANVAS_BINDING}.getBoundingClientRect();
  const scaleX = ${CANVAS_BINDING}.width / rect.width;
  const scaleY = ${CANVAS_BINDING}.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
};
const __eventRaycastHitsEntity = (event, entity) => {
  if (!entity?.enabled) {
    return false;
  }

  const cameraComponent = ${CAMERA_BINDING}?.camera;
  if (!cameraComponent) {
    return false;
  }

  const point = __screenToCanvasPoint(event);
  const near = cameraComponent.screenToWorld(point.x, point.y, cameraComponent.nearClip);
  const far = cameraComponent.screenToWorld(point.x, point.y, cameraComponent.farClip);
  const direction = far.clone().sub(near).normalize();
  const ray = new pc.Ray(near, direction);
  const renderComponents = entity.findComponents("render");

  for (const render of renderComponents) {
    for (const meshInstance of render.meshInstances ?? []) {
      if (meshInstance.aabb?.intersectsRay(ray)) {
        return true;
      }
    }
  }

  return false;
};
const __parseCssColor = (value) => {
  const parser = document.createElement("canvas").getContext("2d");
  if (!parser) return new pc.Color(0, 0, 0, 1);
  parser.fillStyle = value;
  const normalized = parser.fillStyle;
  if (typeof normalized !== "string") return new pc.Color(0, 0, 0, 1);
  if (normalized.startsWith("#")) {
    const hex = normalized.slice(1);
    const size = hex.length === 3 ? 1 : 2;
    const read = (offset) => {
      const chunk = hex.slice(offset, offset + size);
      const expanded = size === 1 ? chunk + chunk : chunk;
      return parseInt(expanded, 16) / 255;
    };
    return new pc.Color(read(0), read(size), read(size * 2), 1);
  }
  const match = normalized.match(/rgba?\\(([^)]+)\\)/);
  if (!match) return new pc.Color(0, 0, 0, 1);
  const parts = match[1].split(",").map((part) => part.trim());
  return new pc.Color(
    Number(parts[0] ?? 0) / 255,
    Number(parts[1] ?? 0) / 255,
    Number(parts[2] ?? 0) / 255,
    parts[3] === undefined ? 1 : Number(parts[3]),
  );
};
const __loadContainerAsset = async (app, name, url) => {
  return await new Promise((resolve, reject) => {
    const asset = new pc.Asset(name, "container", { url });
    asset.once("load", () => resolve(asset));
    asset.once("error", (error) => reject(error));
    app.assets.add(asset);
    app.assets.load(asset);
  });
};
const __applySoundConfig = (controller) => {
  const volume = Math.max(0, Math.min(1, (controller.baseVolume ?? 1) * ${MASTER_VOLUME_BINDING}));
  const detuneMultiplier = Math.pow(2, (controller.detune ?? 0) / 1200);
  controller.audio.volume = volume;
  controller.audio.playbackRate = Math.max(0.01, (controller.speed ?? 1) * detuneMultiplier);
};
const __createSoundController = (soundName, options = {}) => {
  const src = __soundAssets[soundName];
  if (!src) {
    throw new Error(\`Unknown sound asset: \${soundName}\`);
  }

  const audio = new Audio(src);
  audio.preload = "auto";
  audio.loop = options.loop === true;

  const controller = {
    audio,
    label: soundName,
    persisted: false,
    baseVolume: options.volume ?? 1,
    speedValue: options.speed ?? 1,
    detune: options.detune ?? 0,
    get paused() {
      return audio.paused;
    },
    set paused(value) {
      if (value) {
        audio.pause();
      } else {
        void audio.play().catch(() => {});
      }
    },
    get volume() {
      return controller.baseVolume;
    },
    set volume(value) {
      controller.baseVolume = value;
      __applySoundConfig(controller);
    },
    get speed() {
      return controller.speedValue;
    },
    set speed(value) {
      controller.speedValue = value;
      __applySoundConfig(controller);
    },
    time() {
      return audio.currentTime || 0;
    },
    duration() {
      return Number.isFinite(audio.duration) ? audio.duration : 0;
    },
    seek(seconds) {
      audio.currentTime = Math.max(0, seconds);
    },
    setLabel(label, persist) {
      controller.label = label;
      controller.persisted = persist === true;
    },
  };

  __applySoundConfig(controller);
  ${SOUND_CONTROLLERS_BINDING}.add(controller);
  audio.addEventListener("ended", () => {
    if (!audio.loop) {
      ${SOUND_CONTROLLERS_BINDING}.delete(controller);
    }
  });

  if (options.paused === true) {
    audio.pause();
  } else {
    void audio.play().catch(() => {});
  }

  return controller;
};
const __clearColor = __parseCssColor(${stringify(config?.background ?? "black")});
`;
}

function generateSceneDefaultsSource(_config?: Config): string {
  return `
${CAMERA_BINDING} = new pc.Entity("camera");
${CAMERA_BINDING}.addComponent("camera", { clearColor: __clearColor });
${CAMERA_BINDING}.setLocalPosition(0, 1.5, 8);
${CAMERA_BINDING}.lookAt(0, 0, 0);
${APP_BINDING}.root.addChild(${CAMERA_BINDING});

const __light = new pc.Entity("light");
__light.addComponent("light", { type: "directional", intensity: 1.2 });
__light.setLocalEulerAngles(45, 30, 0);
${APP_BINDING}.root.addChild(__light);

${APP_BINDING}.scene.ambientLight = new pc.Color(0.35, 0.35, 0.35);
`;
}

function generateModelAssetsSource(models: readonly ModelAsset[]): string {
  const lines = [`const ${MODEL_ASSET_BINDING} = {};`];
  for (const model of models) {
    lines.push(
      `${MODEL_ASSET_BINDING}[${stringify(model.name)}] = await __loadContainerAsset(${APP_BINDING}, ${stringify(model.name)}, ${stringify(model.src)});`,
    );
  }
  return lines.join("\n");
}

function indentBlock(source: string): string {
  return source
    .split("\n")
    .map((line) => (line.length > 0 ? `  ${line}` : line))
    .join("\n");
}
