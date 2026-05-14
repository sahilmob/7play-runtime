import type { Config } from "@/generated/ast";
import {
  APP_BINDING,
  CAMERA_BINDING,
  CANVAS_BINDING,
  DT_BINDING,
  SOUND_ASSET_BINDING,
  TIME_BINDING,
} from "@/generation/backends/playcanvas/shared";
import { stringify } from "@/lib/helpers";

type GenerateBootstrapArgs = {
  config?: Config;
  hasModels: boolean;
  hasSoundRuntime: boolean;
  needsTouchRaycast: boolean;
  needsOverlapHelpers: boolean;
};

export function generateBootstrapSource({
  config,
  hasModels,
  hasSoundRuntime,
  needsTouchRaycast,
  needsOverlapHelpers,
}: GenerateBootstrapArgs): string {
  return [
    `import * as pc from "playcanvas";`,
    generateAppSource(),
    generateTimeSource(),
    hasSoundRuntime ? generateSoundStateSource() : "",
    `let ${CAMERA_BINDING};`,
    generateVec3HelperSource(),
    needsTouchRaycast ? generateTouchRaycastHelpers() : "",
    needsOverlapHelpers ? generateOverlapHelpers() : "",
    config?.background !== undefined
      ? generateCssColorHelpers(config)
      : `const __clearColor = new pc.Color(0, 0, 0, 1);`,
    hasModels ? generateModelLoaderHelpers() : "",
    hasSoundRuntime ? generateSoundLoaderHelpers() : "",
    hasSoundRuntime ? generateSoundRuntimeHelpers() : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function generateAppSource(): string {
  return `
const ${CANVAS_BINDING} = document.createElement("canvas");
document.body.style.margin = "0";
document.body.appendChild(${CANVAS_BINDING});

const ${APP_BINDING} = new pc.Application(${CANVAS_BINDING});
${APP_BINDING}.start();
${APP_BINDING}.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
${APP_BINDING}.setCanvasResolution(pc.RESOLUTION_AUTO);
window.addEventListener("resize", () => ${APP_BINDING}.resizeCanvas());
`.trim();
}

function generateTimeSource(): string {
  return `
let ${DT_BINDING} = 0;
let ${TIME_BINDING} = 0;
${APP_BINDING}.on("update", (dt) => {
  ${DT_BINDING} = dt;
  ${TIME_BINDING} += dt;
});
`.trim();
}

function generateSoundStateSource(): string {
  return `
const ${SOUND_ASSET_BINDING} = {};
`.trim();
}

function generateVec3HelperSource(): string {
  return `const __addVec3 = (left, right) => new pc.Vec3(left.x + right.x, left.y + right.y, left.z + right.z);`;
}

function generateTouchRaycastHelpers(): string {
  return `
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
`.trim();
}

function generateOverlapHelpers(): string {
  return `
const __collectRenderMeshInstances = (entity) => {
  if (!entity?.enabled) {
    return [];
  }

  const meshInstances = [];
  for (const render of entity.findComponents("render")) {
    if (render.enabled === false) {
      continue;
    }
    for (const meshInstance of render.meshInstances ?? []) {
      meshInstances.push(meshInstance);
    }
  }
  return meshInstances;
};
const __entitiesOverlap = (left, right) => {
  if (!left?.enabled || !right?.enabled) {
    return false;
  }

  const leftMeshes = __collectRenderMeshInstances(left);
  const rightMeshes = __collectRenderMeshInstances(right);
  if (leftMeshes.length === 0 || rightMeshes.length === 0) {
    return false;
  }

  for (const leftMesh of leftMeshes) {
    for (const rightMesh of rightMeshes) {
      if (leftMesh.aabb && rightMesh.aabb && leftMesh.aabb.intersects(rightMesh.aabb)) {
        return true;
      }
    }
  }

  return false;
};
`.trim();
}

function generateCssColorHelpers(config: Config | undefined): string {
  return `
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
const __clearColor = __parseCssColor(${stringify(config?.background ?? "black")});
`.trim();
}

function generateModelLoaderHelpers(): string {
  return `
const __loadContainerAsset = async (app, name, url) => {
  return await new Promise((resolve, reject) => {
    const asset = new pc.Asset(name, "container", { url });
    asset.once("load", () => resolve(asset));
    asset.once("error", (error) => reject(error));
    app.assets.add(asset);
    app.assets.load(asset);
  });
};
`.trim();
}

function generateSoundLoaderHelpers(): string {
  return `
const __loadSoundAsset = async (app, name, url) => {
  return await new Promise((resolve, reject) => {
    app.assets.loadFromUrl(url, "audio", (error, asset) => {
      if (error || !asset) {
        reject(error ?? new Error(\`Failed to load sound asset: \${name}\`));
        return;
      }
      resolve(asset);
    });
  });
};
`.trim();
}

function generateSoundRuntimeHelpers(): string {
  return `
const __clampVolume = (value) => Math.max(0, Math.min(1, value));
const __detuneToPitch = (speed, detune) =>
  Math.max(0.01, speed * Math.pow(2, (detune ?? 0) / 1200));
const __createSoundController = (soundName, options = {}) => {
  const asset = __soundAssets[soundName];
  if (!asset) {
    throw new Error(\`Unknown sound asset: \${soundName}\`);
  }
  const entity = new pc.Entity(\`sound:\${soundName}\`);
  const baseVolume = __clampVolume(options.volume ?? 1);
  const detune = options.detune ?? 0;
  const speed = options.speed ?? 1;
  const pitch = __detuneToPitch(speed, detune);
  entity.addComponent("sound", {
    positional: false,
    volume: baseVolume,
    pitch,
  });
  ${APP_BINDING}.root.addChild(entity);

  const slot = entity.sound.addSlot("main", {
    asset,
    autoPlay: false,
    loop: options.loop === true,
    overlap: false,
    pitch,
    volume: baseVolume,
  });
  if (!slot) {
    throw new Error(\`Failed to create sound slot: \${soundName}\`);
  }

  let instance = null;
  let paused = options.paused === true;
  let pendingTime = 0;

  const controller = {
    entity,
    slot,
    label: soundName,
    persisted: false,
    baseVolume,
    speedValue: speed,
    detune,
    get paused() {
      return paused;
    },
    set paused(value) {
      paused = value === true;
      if (!instance) {
        return;
      }
      if (value) {
        instance.pause();
      } else {
        if (instance.isPaused) {
          instance.resume();
          return;
        }
        if (instance.isStopped) {
          instance = slot.play();
          if (instance && pendingTime > 0) {
            instance.currentTime = pendingTime;
          }
        }
      }
    },
    get volume() {
      return controller.baseVolume;
    },
    set volume(value) {
      const nextVolume = __clampVolume(value);
      controller.baseVolume = nextVolume;
      entity.sound.volume = nextVolume;
      slot.volume = nextVolume;
      if (instance) {
        instance.volume = nextVolume;
      }
    },
    get speed() {
      return controller.speedValue;
    },
    set speed(value) {
      controller.speedValue = value;
      const nextPitch = __detuneToPitch(value, controller.detune);
      entity.sound.pitch = nextPitch;
      slot.pitch = nextPitch;
      if (instance) {
        instance.pitch = nextPitch;
      }
    },
    time() {
      return instance?.currentTime ?? pendingTime;
    },
    duration() {
      return instance?.duration ?? asset.resource?.duration ?? 0;
    },
    seek(seconds) {
      pendingTime = Math.max(0, seconds);
      if (instance) {
        instance.currentTime = pendingTime;
      }
    },
    setLabel(label, persist) {
      controller.label = label;
      controller.persisted = persist === true;
    },
  };

  ${APP_BINDING}.systems.sound.volume = 1;

  if (!paused) {
    instance = slot.play();
    if (instance) {
      if (pendingTime > 0) {
        instance.currentTime = pendingTime;
      }
      instance.once("end", () => {
        if (!slot.loop && !controller.persisted) {
          entity.destroy();
        }
      });
    }
  }

  return controller;
};
`.trim();
}
