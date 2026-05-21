const whiteoutCampBundlePositions = [
  { x: 0.86, y: 0.26, z: 0.56, rotate: 18, scale: 0.42 },
  { x: 0.94, y: 0.37, z: 0.61, rotate: 25, scale: 0.398 },
  { x: 1.02, y: 0.48, z: 0.66, rotate: 32, scale: 0.376 },
  { x: 1.1, y: 0.59, z: 0.71, rotate: 39, scale: 0.354 },
  { x: 1.18, y: 0.7, z: 0.76, rotate: 46, scale: 0.332 },
  { x: 1.26, y: 0.81, z: 0.81, rotate: 53, scale: 0.31 },
] as const;

const pixelFlowBoardDefs = [
  {
    name: "boardRed",
    goal: 0,
    tint: "#ea6658",
    intakeTint: "#f2b4ad",
    stock: 7,
    token: "tokenRed",
    home: "vec3(-3.15, 0.18, -2.85)",
    origin: "vec3(0.34, 0.18, 1.4)",
  },
  {
    name: "boardBlue",
    goal: 1,
    tint: "#5f84f2",
    intakeTint: "#b2c3fb",
    stock: 6,
    token: "tokenBlue",
    home: "vec3(3.15, 0.18, -2.85)",
    origin: "vec3(-1.46, 0.18, 1.4)",
  },
  {
    name: "boardGreen",
    goal: 2,
    tint: "#42b86c",
    intakeTint: "#a9e2bc",
    stock: 5,
    token: "tokenGreen",
    home: "vec3(-3.15, 0.18, -4.2)",
    origin: "vec3(0.34, 0.18, -0.4)",
  },
  {
    name: "boardYellow",
    goal: 3,
    tint: "#f1c94c",
    intakeTint: "#f9e4a1",
    stock: 8,
    token: "tokenYellow",
    home: "vec3(3.15, 0.18, -4.2)",
    origin: "vec3(-1.46, 0.18, -0.4)",
  },
] as const;

const pixelFlowConveyorStops = [
  "vec3(0, 0.18, -2.3)",
  "vec3(0, 0.18, -1.15)",
  "vec3(0, 0.18, 0)",
  "vec3(0, 0.18, 1.15)",
  "vec3(0, 0.18, 2.3)",
] as const;

function buildWhiteoutSurvivalTemplate() {
  const campBundleRender = whiteoutCampBundlePositions
    .map(
      (bundle, index) => `if (state.progress > ${index}) {
          render(woodBundle, {
            pos: { pos: vec3(${bundle.x}, ${bundle.y}, ${bundle.z}) },
            rotate: { rotation: vec3(0, ${bundle.rotate}, 0) },
            scale: { scalar: ${bundle.scale} },
          });
        }`,
    )
    .join("\n        ");

  return `
const models = {
  worker: "./whiteout-worker.gltf",
  workerClips: "./whiteout-worker-clips.glb",
  tree: "./whiteout-tree.gltf",
  treeStump: "./whiteout-tree-stump.gltf",
  camp: "./whiteout-camp.gltf",
  lumber: "./whiteout-lumber.gltf",
};

const prefabs = {
  woodBundle: {
    components: {
      model: { model: lumber },
      rotate: { rotation: vec3(0, 24, 0) },
      scale: { scalar: 0.3 },
    },
  },
  bareStump: {
    components: {
      model: { model: treeStump },
      rotate: { rotation: vec3(0, 14, 0) },
      scale: { scalar: 0.5 },
    },
  },
  treeNode: {
    state: {
      stock: 1,
      regrowDelay: 3.5,
      regrowTimer: 0,
      depleted: false,
    },
    components: {
      model: { model: tree },
      pos: { pos: vec3(0, 0.1, 0) },
      scale: { scalar: 0.52 },
      visible: { visible: !state.depleted },
    },
    systems: {
      updateTree() {
        if (state.stock <= 0 && !state.depleted) {
          state.depleted = true;
          state.regrowTimer = state.regrowDelay;
        }

        if (state.depleted && state.regrowTimer > 0) {
          state.regrowTimer = state.regrowTimer - dt;
        }

        if (state.depleted && state.regrowTimer <= 0) {
          state.stock = 1;
          state.depleted = false;
          state.regrowTimer = 0;
        }

        if (state.depleted) {
          render(bareStump, {
            pos: { pos: vec3(0, 0.1, 0) },
          });
        }

        whileOverlapping(worker, () => {
          if (worker.state.carried < worker.state.capacity && state.stock > 0) {
            state.stock = 0;
            worker.state.carried = worker.state.carried + 1;
          }
        });
      },
    },
  },
};

const config = {
  background: "#d7e6f1",
  view: "isometric",
  camera: {
    target: "worker",
    minX: -7,
    maxX: 7,
    minZ: -7,
    maxZ: 7,
  },
};

const root = {
  children: {
    campBase: {
      state: {
        progress: 0,
        goal: 10,
        complete: false,
      },
      components: {
        droppable: {},
        model: { model: camp },
        pos: { pos: vec3(0, 0, 0) },
        rotate: { rotation: vec3(0, 42, 0) },
        scale: { vec3: vec3(0.64, 0.64, 0.64) },
      },
      systems: {
        updateCamp() {
          if (!state.complete && state.progress >= state.goal) {
            state.complete = true;
          }

          if (state.progress >= 3) {
            worker.state.capacity = 3;
          }

          if (state.progress >= 7) {
            worker.state.capacity = 4;
          }

          whileOverlapping(worker, () => {
            if (worker.state.carried > 0 && state.progress < state.goal) {
              state.progress = state.progress + 1;
              worker.state.carried = worker.state.carried - 1;
            }
          });

        ${campBundleRender}
        },
      },
    },
    grove: {
      systems: {
        renderForest() {
          for (const pos of ringPositions(vec3(0, 0, 0), 4.6, 9, 20)) {
            render(treeNode, {
              pos: { pos },
            });
          }

          for (const pos of ringPositions(vec3(0, 0, 0), 7.4, 12, 6)) {
            render(treeNode, {
              pos: { pos },
            });
          }
        },
      },
    },
    worker: {
      state: {
        animation: "Idle_Loop",
        dragging: false,
        carried: 0,
        capacity: 2,
      },
      components: {
        joystick: { speed: 3.8, moving: state.dragging },
        model: { model: worker },
        animate: { clip: state.animation, source: workerClips, fade: 0.18 },
        pos: { pos: vec3(0.42, 0, 1.18) },
        rotate: { rotation: vec3(0, 180, 0) },
        scale: { vec3: vec3(0.72, 0.72, 0.72) },
      },
      systems: {
        updateWorker() {
          state.animation = state.dragging ? "Jog_Fwd_Loop" : "Idle_Loop";

          if (state.carried >= 1) {
            render(woodBundle, {
              pos: { pos: vec3(0.26, 1.02, -0.12) },
              rotate: { rotation: vec3(0, 90, 18) },
              scale: { scalar: 0.46 },
            });
          }

          if (state.carried >= 2) {
            render(woodBundle, {
              pos: { pos: vec3(0.21, 1.18, -0.24) },
              rotate: { rotation: vec3(0, 104, 18) },
              scale: { scalar: 0.43 },
            });
          }

          if (state.carried >= 3) {
            render(woodBundle, {
              pos: { pos: vec3(0.16, 1.34, -0.36) },
              rotate: { rotation: vec3(0, 118, 18) },
              scale: { scalar: 0.4 },
            });
          }

          if (state.carried >= 4) {
            render(woodBundle, {
              pos: { pos: vec3(0.11, 1.5, -0.48) },
              rotate: { rotation: vec3(0, 132, 18) },
              scale: { scalar: 0.37 },
            });
          }
        },
      },
    },
  },
};
`.trim();
}

function buildPixelBoard(def: (typeof pixelFlowBoardDefs)[number]) {
  const slotRenders = Array.from({ length: 9 }, (_, index) => {
    return `if (state.stock > ${index}) {
          render(boardPixel, {
            pos: { pos: slots[${index}] },
            tint: { color: "${def.tint}" },
          });
        }`;
  }).join("\n        ");

  return `${def.name}: {
      state: {
        stock: 0,
      },
      components: {
        model: { model: pedestal },
        pos: { pos: ${def.origin} },
        scale: { vec3: vec3(1.6, 0.18, 1.6) },
        tint: { color: "${def.intakeTint}" },
      },
      systems: {
        renderBoard() {
          const slots = gridPositions({
            origin: ${def.origin},
            cols: 3,
            rows: 3,
            step: vec3(0.56, 0, -0.56),
          });

        ${slotRenders}
        },
      },
    }`;
}

function buildPixelToken(def: (typeof pixelFlowBoardDefs)[number]) {
  return `${def.token}: {
      state: {
        dragging: false,
        overIntake: false,
        stock: ${def.stock},
        goal: ${def.goal},
        scheduled: false,
      },
      components: {
        draggable: { dragging: state.dragging },
        model: { model: orb },
        pos: { pos: ${def.home} },
        scale: { scalar: 0.42 },
        tint: { color: "${def.tint}" },
        visible: { visible: state.stock > 0 && !state.scheduled },
      },
      events: {
        enterIntake: enter(intake, () => {
          state.overIntake = true;
        }),
        exitIntake: exit(intake, () => {
          state.overIntake = false;
        }),
        follow: dragMove(() => {
          moveTo(pointer);
        }),
        drop: dragEnd(() => {
          if (state.stock > 0 && !intake.state.occupied && !conveyor.state.occupied && state.overIntake) {
            intake.state.occupied = true;
            intake.state.goal = state.goal;
            intake.state.stock = state.stock;
            state.scheduled = true;
            state.stock = 0;
            state.overIntake = false;
          } else {
            moveTo(${def.home});
          }
        }),
      },
    }`;
}

function buildPixelFlowTemplate() {
  const boardEntries = pixelFlowBoardDefs.map(buildPixelBoard).join(",\n    ");
  const tokenEntries = pixelFlowBoardDefs.map(buildPixelToken).join(",\n    ");
  const conveyorPadRenders = pixelFlowConveyorStops
    .map(
      (stop) => `render(conveyorPlate, {
          pos: { pos: ${stop} },
        });`,
    )
    .join("\n        ");
  const conveyorPixelRenders = pixelFlowConveyorStops
    .map(
      (stop, index) => `if (state.occupied && state.progress === ${index}) {
          render(boardPixel, {
            pos: { pos: ${stop} },
            tint: {
              color:
                state.goal === 0
                  ? "${pixelFlowBoardDefs[0].tint}"
                  : state.goal === 1
                    ? "${pixelFlowBoardDefs[1].tint}"
                    : state.goal === 2
                      ? "${pixelFlowBoardDefs[2].tint}"
                      : "${pixelFlowBoardDefs[3].tint}",
            },
          });
        }`,
    )
    .join("\n        ");

  return `
const models = {
  orb: "./orb.glb",
  pedestal: "./pedestal.glb",
};

const prefabs = {
  boardPixel: {
    components: {
      model: { model: orb },
      scale: { scalar: 0.18 },
    },
  },
  conveyorPlate: {
    components: {
      model: { model: pedestal },
      scale: { vec3: vec3(0.54, 0.12, 0.54) },
    },
  },
};

const config = {
  background: "#0f1320",
  view: "isometric",
};

const root = {
  children: {
    intake: {
      state: {
        occupied: false,
        goal: 0,
        stock: 0,
      },
      components: {
        droppable: {},
        model: { model: pedestal },
        pos: { pos: vec3(0, 0.18, -3.35) },
        scale: { vec3: vec3(0.9, 0.16, 0.9) },
      },
      systems: {
        renderIntake() {
          if (state.occupied) {
            render(boardPixel, {
              pos: { pos: vec3(0, 0.52, -3.35) },
              tint: {
                color:
                  state.goal === 0
                    ? "${pixelFlowBoardDefs[0].tint}"
                    : state.goal === 1
                      ? "${pixelFlowBoardDefs[1].tint}"
                      : state.goal === 2
                        ? "${pixelFlowBoardDefs[2].tint}"
                        : "${pixelFlowBoardDefs[3].tint}",
              },
              scale: { scalar: 0.28 },
            });
          }
        },
      },
    },
    conveyor: {
      state: {
        occupied: false,
        goal: 0,
        stock: 0,
        progress: 0,
        cooldown: 0,
      },
      systems: {
        flow() {
          if (!state.occupied && intake.state.occupied) {
            state.occupied = true;
            state.goal = intake.state.goal;
            state.stock = intake.state.stock;
            state.progress = 0;
            state.cooldown = 0.35;
            intake.state.occupied = false;
            intake.state.goal = 0;
            intake.state.stock = 0;
          }

          if (state.occupied && state.cooldown > 0) {
            state.cooldown = state.cooldown - dt;
          }

          if (state.occupied && state.cooldown <= 0 && state.progress < ${
            pixelFlowConveyorStops.length - 1
          }) {
            state.progress = state.progress + 1;
            state.cooldown = 0.35;
          }

          if (state.occupied && state.progress === ${
            pixelFlowConveyorStops.length - 1
          } && state.cooldown <= 0 && state.stock > 0) {
            if (state.goal === 0) {
              boardRed.state.stock = boardRed.state.stock + 1;
            } else if (state.goal === 1) {
              boardBlue.state.stock = boardBlue.state.stock + 1;
            } else if (state.goal === 2) {
              boardGreen.state.stock = boardGreen.state.stock + 1;
            } else {
              boardYellow.state.stock = boardYellow.state.stock + 1;
            }

            state.stock = state.stock - 1;
            state.cooldown = 0.25;
          }

          if (state.occupied && state.stock <= 0 && state.progress === ${
            pixelFlowConveyorStops.length - 1
          } && state.cooldown <= 0) {
            state.occupied = false;
            state.goal = 0;
            state.progress = 0;
          }

        ${conveyorPadRenders}

        ${conveyorPixelRenders}
        },
      },
    },
    ${boardEntries},
    ${tokenEntries}
  },
};
`.trim();
}

const templates = {
  tapCollectPrototype: {
    title: "Tap and collect prototype",
    src: `
const config = {
  background: "#0f1320",
};

const models = {
  orb: "./orb.glb",
  pedestal: "./pedestal.glb",
};

const sounds = {
  collect: "./collect.mp3",
};

const root = {
  children: {
    pedestalBase: {
      components: {
        model: { model: pedestal },
        pos: { pos: vec3(0, -1.5, 0) },
        scale: { vec3: vec3(4, 0.5, 4) },
      },
    },
    collectible: {
      state: {
        collected: false,
        taps: 0,
      },
      components: {
        model: { model: orb },
        visible: { visible: !state.collected },
        pos: { pos: vec3(0, 0.35, 0) },
        rotate: { rotation: vec3(0, 180, 0) },
        scale: { vec3: vec3(0.9, 0.9, 0.9) },
      },
      systems: {
        spin() {
          if (!state.collected) {
            rotateBy(45);
          }
        },
      },
      events: {
        collectTap: touchStart(() => {
          if (!state.collected) {
            state.collected = true;
            state.taps = state.taps + 1;
            playSoundOnce(collect, { volume: 1 });
          }
        }),
      },
    },
  },
};
`.trim(),
  },
  whiteoutSurvivalPrototype: {
    title: "Whiteout survival",
    src: buildWhiteoutSurvivalTemplate(),
  },
  pixelFlowPrototype: {
    title: "Pixel flow",
    src: buildPixelFlowTemplate(),
  },
} as const;

export default templates;
