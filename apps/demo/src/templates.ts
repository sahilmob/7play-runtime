import twoDTemplates from "@7play/templates/demo";
import burpSoundUrl from "./assets/sound/burp.mp3";
import humSoundUrl from "./assets/sound/OtherworldlyFoe.mp3";

export type DemoMode = "2d" | "3d";

type DemoTemplate = {
  title: string;
  src: string;
};

type DemoTemplateGroup = {
  backend: "kaplay" | "playcanvas" | "threejs";
  documentUri: string;
  languageId: "seven-play-2d" | "seven-play-3d";
  templates: Record<string, DemoTemplate>;
};

const ORB_MODEL_URL =
  "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Duck/glTF-Binary/Duck.glb";
const PEDESTAL_MODEL_URL =
  "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BoxTextured/glTF-Binary/BoxTextured.glb";

const threeDTemplates = {
  tapCollectPrototype: {
    title: "Tap and collect prototype",
    src: `
config {
  background "#0f1320";
};

models [orb "${ORB_MODEL_URL}", pedestal "${PEDESTAL_MODEL_URL}"];
sounds [collect "${burpSoundUrl}", hum "${humSoundUrl}"];

entity {
  systems [
    ambience soundController hum loop volume 0.25;
  ];
  children [{
    name pedestalBase;
    components [
      model pedestal;
      pos vec3(0, -1.5, 0);
      scale vec3(4, 0.5, 4);
    ];
  };{
    name collectible;
    state [
      boolean collected false;
      scalar taps 0;
    ];
    components [
      model orb;
      visible !state.collected;
      pos vec3(0, 0.35, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.9, 0.9, 0.9);
    ];
    systems [
      rotateBy vec3(0, 45, 0);
    ];
    events [
      collectTap touchStart {
        if !state.collected {
          set state.collected true;
          set state.taps (state.taps + 1);
          playSoundOnce collect volume 1;
          rotateBy vec3(0, 90, 0);
          moveBy vec3(0, 0.25, 0);
          toggleSound ambience;
          log concat ["collect taps=", fixed (state.taps) 0];
        };
      };
    ];
  };];
};
`.trim(),
  },
  timedRevealPrototype: {
    title: "Timed reveal prototype",
    src: `
config {
  background "#101522";
};

models [reward "${ORB_MODEL_URL}", cover "${PEDESTAL_MODEL_URL}"];

entity {
  children [{
    name coverObject;
    state [
      boolean removed false;
    ];
    components [
      model cover;
      pos vec3(0, -0.5, 0);
      scale vec3(3, 1.5, 3);
    ];
    events [
      cleanup update {
        if !state.removed && time > 1.5 {
          set state.removed true;
          entity coverObject.destroy();
        };
      };
    ];
  };{
    name rewardObject;
    components [
      model reward;
      visible time >= 1.5;
      pos vec3(0, 0.5, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.9, 0.9, 0.9);
    ];
    systems [
      rotateBy vec3(0, 30, 0);
    ];
    events [
      revealTick update {
        if time > 2.5 {
          moveBy vec3(0, 0.1, 0);
        };
      };
    ];
  };];
};
`.trim(),
  },
  overlapZonePrototype: {
    title: "Overlap zone prototype",
    src: `
config {
  background "#0d1726";
};

models [orb "${ORB_MODEL_URL}", zone "${PEDESTAL_MODEL_URL}"];
sounds [collect "${burpSoundUrl}"];

entity {
  children [{
    name runner;
    state [
      boolean scored false;
    ];
    components [
      model orb;
      pos vec3(-2.5, 0.25, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.65, 0.65, 0.65);
    ];
    systems [
      if !state.scored {
        moveBy vec3((dt * 1.25), 0, 0);
        rotateBy vec3(0, 50, 0);
      };
    ];
    events [
      scoreCheck update {
        if !state.scored && overlaps(runner, targetZone) {
          set state.scored true;
          playSoundOnce collect volume 1;
          entity targetZone.destroy();
        };
      };
    ];
  };{
    name targetZone;
    components [
      model zone;
      pos vec3(1.5, 0.15, 0);
      scale vec3(1.8, 1.8, 1.8);
    ];
  };];
};
`.trim(),
  },
  dragToZonePrototype: {
    title: "Drag to zone prototype",
    src: `
config {
  background "#121a2a";
};

models [orb "${ORB_MODEL_URL}", zone "${PEDESTAL_MODEL_URL}"];

entity {
  children [{
    name token;
    state [
      boolean placed false;
    ];
    components [
      draggable;
      model orb;
      pos vec3(-2.2, 0.2, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.7, 0.7, 0.7);
    ];
    events [
      pick dragStart {
        set state.placed false;
      };
      follow dragMove {
        moveTo pointer;
      };
      drop dragEnd {
        if overlaps(token, dropZone) {
          set state.placed true;
          moveTo dropZone.pos;
        };
      };
    ];
  };{
    name dropZone;
    components [
      goalZone;
      model zone;
      pos vec3(2.1, 0.15, 0);
      scale vec3(1.8, 1.8, 1.8);
    ];
  };];
};
`.trim(),
  },
  sortIntoSlotPrototype: {
    title: "Sort into slot (droppable + goalZone)",
    src: `
config {
  background "#151d2b";
};

models [orb "${ORB_MODEL_URL}", zone "${PEDESTAL_MODEL_URL}"];

entity {
  children [{
    name previewSlot;
    state [
      boolean hovered false;
    ];
    components [
      droppable;
      model zone;
      pos vec3(0.4, 0.15, 0);
      scale vec3(1.4, 1.4, 1.4);
    ];
    events [
      tokenEnter enter token {
        if token.state.dragging {
          set state.hovered true;
        };
      };
      tokenExit exit token {
        set state.hovered false;
      };
    ];
  };{
    name previewSlotGlow;
    components [
      model zone;
      visible previewSlot.state.hovered;
      pos vec3(0.4, 0.15, 0);
      scale vec3(1.7, 1.7, 1.7);
    ];
  };{
    name goalSlot;
    state [
      boolean hovered false;
    ];
    components [
      goalZone;
      model zone;
      pos vec3(2.6, 0.15, 0);
      scale vec3(1.8, 1.8, 1.8);
    ];
    events [
      tokenEnter enter token {
        if token.state.dragging {
          set state.hovered true;
        };
      };
      tokenExit exit token {
        set state.hovered false;
      };
    ];
  };{
    name goalSlotGlow;
    components [
      model zone;
      visible goalSlot.state.hovered;
      pos vec3(2.6, 0.15, 0);
      scale vec3(2.1, 2.1, 2.1);
    ];
  };{
    name token;
    state [
      boolean dragging false;
      boolean placed false;
    ];
    components [
      draggable;
      model orb;
      pos vec3(-2.2, 0.2, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.7, 0.7, 0.7);
    ];
    events [
      pick dragStart {
        set state.dragging true;
        set state.placed false;
        set previewSlot.state.hovered false;
        set goalSlot.state.hovered false;
      };
      follow dragMove {
        moveTo pointer;
      };
      drop dragEnd {
        set state.dragging false;
        if overlaps(token, goalSlot) {
          set state.placed true;
          moveTo goalSlot.pos;
        };
        set previewSlot.state.hovered false;
        set goalSlot.state.hovered false;
      };
    ];
  };];
};
`.trim(),
  },
} as const satisfies Record<string, DemoTemplate>;

export const demoTemplateGroups: Record<DemoMode, DemoTemplateGroup> = {
  "2d": {
    backend: "kaplay",
    documentUri: "inmemory://model/demo.sp2",
    languageId: "seven-play-2d",
    templates: twoDTemplates,
  },
  "3d": {
    backend: "threejs",
    documentUri: "inmemory://model/demo.sp3",
    languageId: "seven-play-3d",
    templates: threeDTemplates,
  },
};

export const defaultTemplateIds: Record<DemoMode, string> = {
  "2d": "firstGame",
  "3d": "tapCollectPrototype",
};
