const pixelViewColors = [
  {
    suffix: "Red",
    goal: 0,
    tint: "#ea6658",
    stock: 7,
    boardName: "boardRed",
    propName: "propRed",
    home: "vec3(-1.08, 0.18, -3.35)",
    boardPositions: [
      "vec3(0.28, 0, 1.4)",
      "vec3(0.84, 0, 1.4)",
      "vec3(1.4, 0, 1.4)",
      "vec3(0.28, 0, 0.84)",
      "vec3(0.84, 0, 0.84)",
      "vec3(1.4, 0, 0.84)",
      "vec3(0.28, 0, 0.28)",
      "vec3(0.84, 0, 0.28)",
      "vec3(1.4, 0, 0.28)",
    ],
  },
  {
    suffix: "Blue",
    goal: 1,
    tint: "#5f84f2",
    stock: 6,
    boardName: "boardBlue",
    propName: "propBlue",
    home: "vec3(1.08, 0.18, -3.35)",
    boardPositions: [
      "vec3(-1.4, 0, 1.4)",
      "vec3(-0.84, 0, 1.4)",
      "vec3(-0.28, 0, 1.4)",
      "vec3(-1.4, 0, 0.84)",
      "vec3(-0.84, 0, 0.84)",
      "vec3(-0.28, 0, 0.84)",
      "vec3(-1.4, 0, 0.28)",
      "vec3(-0.84, 0, 0.28)",
      "vec3(-0.28, 0, 0.28)",
    ],
  },
  {
    suffix: "Green",
    goal: 2,
    tint: "#42b86c",
    stock: 5,
    boardName: "boardGreen",
    propName: "propGreen",
    home: "vec3(-1.08, 0.18, -4.15)",
    boardPositions: [
      "vec3(0.28, 0, -0.28)",
      "vec3(0.84, 0, -0.28)",
      "vec3(1.4, 0, -0.28)",
      "vec3(0.28, 0, -0.84)",
      "vec3(0.84, 0, -0.84)",
      "vec3(1.4, 0, -0.84)",
      "vec3(0.28, 0, -1.4)",
      "vec3(0.84, 0, -1.4)",
      "vec3(1.4, 0, -1.4)",
    ],
  },
  {
    suffix: "Yellow",
    goal: 3,
    tint: "#f1c94c",
    stock: 8,
    boardName: "boardYellow",
    propName: "propYellow",
    home: "vec3(1.08, 0.18, -4.15)",
    boardPositions: [
      "vec3(-1.4, 0, -0.28)",
      "vec3(-0.84, 0, -0.28)",
      "vec3(-0.28, 0, -0.28)",
      "vec3(-1.4, 0, -0.84)",
      "vec3(-0.84, 0, -0.84)",
      "vec3(-0.28, 0, -0.84)",
      "vec3(-1.4, 0, -1.4)",
      "vec3(-0.84, 0, -1.4)",
      "vec3(-0.28, 0, -1.4)",
    ],
  },
] as const;

const pixelViewPlatePositions = [
  { x: -2.7, z: -2.48 },
  { x: -2.7, z: -1.22 },
  { x: -2.7, z: 0 },
  { x: -2.7, z: 1.24 },
  { x: -1.1, z: 2.52 },
  { x: 1.1, z: 2.52 },
  { x: 2.7, z: 1.24 },
  { x: 2.7, z: 0 },
  { x: 2.7, z: -1.22 },
  { x: 2.7, z: -2.48 },
] as const;

function indentBlock(text: string, spaces = 2) {
  const prefix = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line) => (line.length > 0 ? `${prefix}${line}` : line))
    .join("\n");
}

function buildPixelViewBoardGroup(def: (typeof pixelViewColors)[number]) {
  const slotListName = `${def.boardName}Slots`;
  return `{
  name ${def.boardName};
  state [
    scalar stock 9;
  ];
  visuals [
    repeat each slot, index in ${slotListName} {
      if state.stock > index {
        render prefab boardPixel with [
          pos slot;
          tint "${def.tint}";
        ];
      };
    };
  ];
}`;
}

function buildPixelViewPositionList(def: (typeof pixelViewColors)[number]) {
  const slotListName = `${def.boardName}Slots`;
  const items = def.boardPositions.map((pos) => `${pos};`).join("\n");
  return `${slotListName} [
${indentBlock(items, 2)}
];`;
}

function buildPixelViewGoalPayload(y: string, scale: string, tint: string) {
  return `render prefab boardPixel with [
  pos vec3(0, ${y}, 0);
  scale ${scale};
  tint "${tint}";
];`;
}

function buildPixelViewWaitingZone() {
  const cases = pixelViewColors
    .map(
      (def) => `if state.goal == ${def.goal} {
${indentBlock(
  [
    buildPixelViewGoalPayload("0.24", "vec3(0.72, 0.5, 0.72)", def.tint),
    buildPixelViewGoalPayload("0.56", "vec3((0.22 + (state.stock * 0.02)), 0.08, 0.22)", def.tint),
  ].join("\n"),
  10,
)}
        };`,
    )
    .join("\n");
  return `{
  name waitingZone;
  state [
    boolean occupied false;
    scalar goal 0;
    scalar stock 0;
  ];
  components [
    droppable;
    model tile;
    pos vec3(0, 0.02, -2.7);
    scale vec3(0.92, 0.08, 0.92);
  ];
  visuals [
    render prefab waitingPad with [
      pos vec3(0, 0, 0);
    ];
    if state.occupied {
${indentBlock(cases, 6)}
    };
  ];
}`;
}

function buildPixelViewPlate(name: string) {
  const progressRules = [
    [9, 8],
    [8, 7],
    [7, 6],
    [6, 5],
    [5, 4],
    [4, 3],
    [3, 2],
    [2, 1],
    [1, 0],
  ]
    .map(
      ([from, to]) => `if state.occupied && state.speed <= 0 && state.progress == ${from} {
  set state.progress ${to};
  set state.speed 0.62;
};`,
    )
    .join("\n");

  const consumeRules = pixelViewColors
    .map(
      (
        def,
      ) => `if state.occupied && state.stock > 0 && state.speed == 0.62 && state.goal == ${def.goal} && state.progress >= 2 && state.progress <= 7 && ${def.boardName}.state.stock > 0 {
  set ${def.boardName}.state.stock (${def.boardName}.state.stock - 1);
  set state.stock (state.stock - 1);
};`,
    )
    .join("\n");

  const depletedRules = pixelViewColors
    .map(
      (def) => `if state.occupied && state.stock <= 0 && state.goal == ${def.goal} {
  set ${def.propName}.state.stock 0;
  set ${def.propName}.state.scheduled false;
  set state.occupied false;
  set state.canReturn false;
  set state.progress 9;
  set state.speed 0;
  set state.stock 0;
  set state.goal 0;
};`,
    )
    .join("\n");

  const returnRules = pixelViewColors
    .map(
      (
        def,
      ) => `if state.occupied && state.canReturn && state.speed <= 0 && state.progress == 0 && state.stock > 0 && state.goal == ${def.goal} {
  set ${def.propName}.state.stock state.stock;
  set ${def.propName}.state.scheduled false;
  set state.occupied false;
  set state.canReturn false;
  set state.progress 9;
  set state.speed 0;
  set state.stock 0;
  set state.goal 0;
};`,
    )
    .join("\n");

  const visuals = pixelViewPlatePositions
    .map(
      (pos, index) => `if state.progress == ${index} {
  render prefab conveyorPlate with [
    pos vec3(${pos.x}, 0.02, ${pos.z});
  ];
  if state.occupied {
    render prefab boardPixel with [
      pos vec3(${pos.x}, 0.28, ${pos.z});
      scale vec3(0.68, 0.44, 0.68);
      tint if state.goal == 0 "#ea6658" if state.goal == 1 "#5f84f2" if state.goal == 2 "#42b86c" "#f1c94c";
    ];
    render prefab boardPixel with [
      pos vec3(${pos.x}, 0.56, ${pos.z});
      scale vec3((0.18 + (state.stock * 0.03)), 0.08, 0.18);
      tint if state.goal == 0 "#ea6658" if state.goal == 1 "#5f84f2" if state.goal == 2 "#42b86c" "#f1c94c";
    ];
  };
};`,
    )
    .join("\n");

  return `{
  name ${name};
  state [
    scalar progress 9;
    scalar speed 0;
    boolean occupied false;
    boolean canReturn false;
    scalar goal 0;
    scalar stock 0;
  ];
  systems [
    if !state.occupied && waitingZone.state.occupied && state.progress == 9 {
      set state.occupied true;
      set state.canReturn false;
      set state.goal waitingZone.state.goal;
      set state.stock waitingZone.state.stock;
      set state.speed 0.42;
      set waitingZone.state.occupied false;
      set waitingZone.state.goal 0;
      set waitingZone.state.stock 0;
    };
    if state.occupied && state.speed > 0 {
      set state.speed (state.speed - dt);
    };
${indentBlock(progressRules, 4)}
    if state.occupied && state.progress != 9 {
      set state.canReturn true;
    };
${indentBlock(consumeRules, 4)}
${indentBlock(depletedRules, 4)}
${indentBlock(returnRules, 4)}
  ];
  visuals [
${indentBlock(visuals, 4)}
  ];
}`;
}

function buildPixelViewProp(def: (typeof pixelViewColors)[number]) {
  return `{
  name ${def.propName};
  state [
    boolean dragging false;
    boolean scheduled false;
    scalar goal ${def.goal};
    scalar stock ${def.stock};
  ];
  components [
    draggable dragging dragging;
    model tile;
    tint "${def.tint}";
    visible !state.scheduled && state.stock > 0;
    pos ${def.home};
    scale vec3(0.86, 0.12, 0.86);
  ];
  visuals [
    if !state.scheduled && state.stock > 0 {
      render prefab rackPad with [
        pos vec3(0, -0.16, 0);
      ];
      render prefab boardPixel with [
        pos vec3(0, 0, 0);
        scale vec3(0.82, 0.52, 0.82);
        tint "${def.tint}";
      ];
      render prefab boardPixel with [
        pos vec3(0, 0.34, 0);
        scale vec3((0.18 + (state.stock * 0.028)), 0.08, 0.18);
        tint "${def.tint}";
      ];
    };
  ];
  events [
    pick dragStart {
    };
    follow dragMove {
      moveTo pointer;
    };
    drop dragEnd {
      if overlaps(${def.propName}, waitingZone) && !waitingZone.state.occupied {
        set state.scheduled true;
        set waitingZone.state.occupied true;
        set waitingZone.state.goal state.goal;
        set waitingZone.state.stock state.stock;
        moveTo waitingZone.pos;
      } else {
        moveTo ${def.home};
      };
    };
    home update {
      if !state.dragging && !state.scheduled {
        moveTo ${def.home};
      };
    };
  ];
}`;
}

function buildPixelViewPrototype() {
  const positionLists = pixelViewColors.map(buildPixelViewPositionList).join("\n");
  const boardGroups = pixelViewColors.map(buildPixelViewBoardGroup).join(";");
  const plates = ["plateA", "plateB", "plateC"].map(buildPixelViewPlate).join(";");
  const props = pixelViewColors.map(buildPixelViewProp).join(";");

  return `
config {
  background "#edf3f8";
  view topdown;
};

models [piece "./orb.glb", tile "./pedestal.glb"];

positions [
${indentBlock(positionLists, 2)}
];

prefabs [{
  name boardPixel;
  components [
    model tile;
    scale vec3(0.44, 0.08, 0.44);
  ];
};{
  name conveyorPlate;
  components [
    model tile;
    scale vec3(0.62, 0.1, 0.62);
  ];
};{
  name waitingPad;
  components [
    model tile;
    scale vec3(0.92, 0.08, 0.92);
  ];
};{
  name rackPad;
  components [
    model tile;
    scale vec3(0.86, 0.08, 0.86);
  ];
};];

entity {
  children [{
    name boardBacking;
    components [
      model tile;
      pos vec3(0, -0.18, 0);
      scale vec3(4.6, 0.12, 4.6);
    ];
  };{
    name pixelBoard;
    children [${boardGroups};];
  };${buildPixelViewWaitingZone()};${plates};${props};];
};
`.trim();
}

const templates = {
  tapCollectPrototype: {
    title: "Tap and collect prototype",
    src: `
config {
  background "#0f1320";
};

models [orb "./orb.glb", pedestal "./pedestal.glb"];
sounds [collect "./collect.mp3", hum "./hum.mp3"];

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

models [reward "./orb.glb", cover "./pedestal.glb"];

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

models [orb "./orb.glb", zone "./pedestal.glb"];
sounds [collect "./collect.mp3"];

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

models [orb "./orb.glb", zone "./pedestal.glb"];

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
      droppable;
      model zone;
      pos vec3(2.1, 0.15, 0);
      scale vec3(1.8, 1.8, 1.8);
    ];
  };];
};
`.trim(),
  },
  sortIntoSlotPrototype: {
    title: "Sort into slot (enter/exit + droppable)",
    src: `
config {
  background "#151d2b";
};

models [orb "./orb.glb", zone "./pedestal.glb"];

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
      droppable;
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
      draggable dragging dragging;
      model orb;
      pos vec3(-2.2, 0.2, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.7, 0.7, 0.7);
    ];
    events [
      pick dragStart {
        set state.placed false;
        set previewSlot.state.hovered false;
        set goalSlot.state.hovered false;
      };
      follow dragMove {
        moveTo pointer;
      };
      drop dragEnd {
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
  gatherDepositPrototype: {
    title: "Gather and deposit prototype",
    src: `
config {
  background "#dce9f2";
  view isometric;
};

models [worker "./orb.glb", crate "./pedestal.glb"];

entity {
  children [{
    name sourcePile;
    state [
      scalar stock 3;
    ];
    components [
      model crate;
      pos vec3(-3.2, 0, -1.4);
      scale vec3(1.6, 1.2, 1.6);
    ];
    children [{
      name sourcePileStackA;
      components [
        model crate;
        visible sourcePile.state.stock >= 1;
        pos vec3(0, 0.7, 0);
        scale vec3(0.45, 0.45, 0.45);
      ];
    };{
      name sourcePileStackB;
      components [
        model crate;
        visible sourcePile.state.stock >= 2;
        pos vec3(0.5, 1.05, 0);
        scale vec3(0.35, 0.35, 0.35);
      ];
    };{
      name sourcePileStackC;
      components [
        model crate;
        visible sourcePile.state.stock >= 3;
        pos vec3(-0.45, 1.05, 0);
        scale vec3(0.35, 0.35, 0.35);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
          log concat ["collect carried=", fixed (worker.state.carried) 0, " stock=", fixed (state.stock) 0];
        };
      };
    ];
  };{
    name buildPad;
    state [
      scalar progress 0;
      scalar goal 3;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      pos vec3(2.8, 0, 1.4);
      scale vec3(1.9, 0.7, 1.9);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set unlockedStation.state.revealed true;
      };
    ];
    children [{
      name buildPadGlow;
      components [
        model crate;
        visible buildPad.state.hovered && !buildPad.state.complete;
        pos vec3(0, 0.1, 0);
        scale vec3(2.15, 0.8, 2.15);
      ];
    };{
      name progressCrateA;
      components [
        model crate;
        visible buildPad.state.progress >= 1;
        pos vec3(-0.45, 0.7, 0);
        scale vec3(0.35, 0.35, 0.35);
      ];
    };{
      name progressCrateB;
      components [
        model crate;
        visible buildPad.state.progress >= 2;
        pos vec3(0, 1.05, 0);
        scale vec3(0.35, 0.35, 0.35);
      ];
    };{
      name progressCrateC;
      components [
        model crate;
        visible buildPad.state.progress >= 3;
        pos vec3(0.45, 0.7, 0);
        scale vec3(0.35, 0.35, 0.35);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          set state.hovered true;
        };
        if worker.state.dragging && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
          log concat ["deposit progress=", fixed (state.progress) 0, " carried=", fixed (worker.state.carried) 0];
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name unlockedStation;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(4.4, 0.35, 2.25);
      scale vec3(1.5, 1.4, 1.5);
    ];
    systems [
      rotateBy vec3(0, 20, 0);
    ];
  };{
    name worker;
    state [
      boolean dragging false;
      scalar carried 0;
      scalar capacity 3;
    ];
    components [
      draggable dragging dragging;
      model worker;
      pos vec3(-0.4, 0.25, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.65, 0.65, 0.65);
    ];
    events [
      pick dragStart {
        set buildPad.state.hovered false;
      };
      follow dragMove {
        moveTo pointer;
      };
      drop dragEnd {
        set buildPad.state.hovered false;
      };
    ];
  };{
    name workerCarryA;
    components [
      model crate;
      visible worker.state.carried >= 1;
      pos vec3((-0.05 + worker.pos.x), (1.1 + worker.pos.y), (0.25 + worker.pos.z));
      scale vec3(0.26, 0.26, 0.26);
    ];
  };{
    name workerCarryB;
    components [
      model crate;
      visible worker.state.carried >= 2;
      pos vec3((-0.32 + worker.pos.x), (1.34 + worker.pos.y), (0.08 + worker.pos.z));
      scale vec3(0.22, 0.22, 0.22);
    ];
  };{
    name workerCarryC;
    components [
      model crate;
      visible worker.state.carried >= 3;
      pos vec3((0.18 + worker.pos.x), (1.32 + worker.pos.y), (-0.02 + worker.pos.z));
      scale vec3(0.22, 0.22, 0.22);
    ];
  };];
};
`.trim(),
  },
  stockAndBuildPrototype: {
    title: "Stock and build prototype",
    src: `
config {
  background "#d7e4ef";
  view isometric;
};

models [worker "./orb.glb", crate "./pedestal.glb"];

entity {
  children [{
    name supplyCache;
    state [
      scalar stock 2;
    ];
    components [
      model crate;
      pos vec3(-2.9, 0, 1.8);
      scale vec3(1.7, 1.1, 1.7);
    ];
    children [{
      name supplyCacheTopA;
      components [
        model crate;
        visible supplyCache.state.stock >= 1;
        pos vec3(0, 0.65, 0);
        scale vec3(0.42, 0.42, 0.42);
      ];
    };{
      name supplyCacheTopB;
      components [
        model crate;
        visible supplyCache.state.stock >= 2;
        pos vec3(0.45, 0.95, 0);
        scale vec3(0.32, 0.32, 0.32);
      ];
    };];
    systems [
      while overlapping carrier {
        if carrier.state.dragging {
          if carrier.state.carried < carrier.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set carrier.state.carried (carrier.state.carried + 1);
          };
          log concat ["collect carried=", fixed (carrier.state.carried) 0, " stock=", fixed (state.stock) 0];
        };
      };
    ];
  };{
    name beaconSite;
    state [
      scalar progress 0;
      scalar goal 2;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      pos vec3(2.5, 0, -1.7);
      scale vec3(2.0, 0.55, 2.0);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set finishedBeacon.state.revealed true;
      };
    ];
    children [{
      name beaconSiteGlow;
      components [
        model crate;
        visible beaconSite.state.hovered && !beaconSite.state.complete;
        pos vec3(0, 0.1, 0);
        scale vec3(2.25, 0.7, 2.25);
      ];
    };{
      name beaconStackA;
      components [
        model crate;
        visible beaconSite.state.progress >= 1;
        pos vec3(-0.4, 0.65, 0);
        scale vec3(0.34, 0.34, 0.34);
      ];
    };{
      name beaconStackB;
      components [
        model crate;
        visible beaconSite.state.progress >= 2;
        pos vec3(0.05, 0.95, 0);
        scale vec3(0.34, 0.34, 0.34);
      ];
    };];
    systems [
      while overlapping carrier {
        if carrier.state.dragging {
          set state.hovered true;
        };
        if carrier.state.dragging && !state.complete {
          if carrier.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set carrier.state.carried (carrier.state.carried - 1);
          };
          log concat ["deposit progress=", fixed (state.progress) 0, " carried=", fixed (carrier.state.carried) 0];
        };
      };
    ];
    events [
      carrierExit exit carrier {
        set state.hovered false;
      };
    ];
  };{
    name finishedBeacon;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(4.0, 0.45, -2.6);
      scale vec3(1.35, 1.8, 1.35);
    ];
    systems [
      rotateBy vec3(0, 28, 0);
    ];
  };{
    name carrier;
    state [
      boolean dragging false;
      scalar carried 0;
      scalar capacity 2;
    ];
    components [
      draggable dragging dragging;
      model worker;
      pos vec3(-0.3, 0.25, -0.2);
      rotate vec3(0, 180, 0);
      scale vec3(0.65, 0.65, 0.65);
    ];
    events [
      pick dragStart {
        set beaconSite.state.hovered false;
      };
      follow dragMove {
        moveTo pointer;
      };
      drop dragEnd {
        set beaconSite.state.hovered false;
      };
    ];
  };{
    name carrierCrateA;
    components [
      model crate;
      visible carrier.state.carried >= 1;
      pos vec3((0.02 + carrier.pos.x), (1.08 + carrier.pos.y), (0.22 + carrier.pos.z));
      scale vec3(0.26, 0.26, 0.26);
    ];
  };{
    name carrierCrateB;
    components [
      model crate;
      visible carrier.state.carried >= 2;
      pos vec3((-0.24 + carrier.pos.x), (1.3 + carrier.pos.y), (0.08 + carrier.pos.z));
      scale vec3(0.22, 0.22, 0.22);
    ];
  };];
};
`.trim(),
  },
  dualSourceBuildPrototype: {
    title: "Dual source build prototype",
    src: `
config {
  background "#d8e7f1";
  view isometric;
};

models [worker "./orb.glb", crate "./pedestal.glb"];

entity {
  children [{
    name northPile;
    state [
      scalar stock 2;
    ];
    components [
      model crate;
      pos vec3(-2.2, 0, -1.2);
      scale vec3(1.35, 1.0, 1.35);
    ];
    children [{
      name northPileTopA;
      components [
        model crate;
        visible northPile.state.stock >= 1;
        pos vec3(0, 0.58, 0);
        scale vec3(0.34, 0.34, 0.34);
      ];
    };{
      name northPileTopB;
      components [
        model crate;
        visible northPile.state.stock >= 2;
        pos vec3(0.4, 0.86, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
          log concat ["north collect carried=", fixed (worker.state.carried) 0, " stock=", fixed (state.stock) 0];
        };
      };
    ];
  };{
    name southPile;
    state [
      scalar stock 2;
    ];
    components [
      model crate;
      pos vec3(-2.2, 0, 1.2);
      scale vec3(1.35, 1.0, 1.35);
    ];
    children [{
      name southPileTopA;
      components [
        model crate;
        visible southPile.state.stock >= 1;
        pos vec3(0, 0.58, 0);
        scale vec3(0.34, 0.34, 0.34);
      ];
    };{
      name southPileTopB;
      components [
        model crate;
        visible southPile.state.stock >= 2;
        pos vec3(0.4, 0.86, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
          log concat ["south collect carried=", fixed (worker.state.carried) 0, " stock=", fixed (state.stock) 0];
        };
      };
    ];
  };{
    name bridgeSite;
    state [
      scalar progress 0;
      scalar goal 4;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      pos vec3(2.0, 0, 0);
      scale vec3(1.85, 0.55, 1.85);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set finishedBridge.state.revealed true;
      };
    ];
    children [{
      name bridgeSiteGlow;
      components [
        model crate;
        visible bridgeSite.state.hovered && !bridgeSite.state.complete;
        pos vec3(0, 0.08, 0);
        scale vec3(2.1, 0.68, 2.1);
      ];
    };{
      name bridgeProgressA;
      components [
        model crate;
        visible bridgeSite.state.progress >= 1;
        pos vec3(-0.45, 0.58, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };{
      name bridgeProgressB;
      components [
        model crate;
        visible bridgeSite.state.progress >= 2;
        pos vec3(-0.15, 0.86, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };{
      name bridgeProgressC;
      components [
        model crate;
        visible bridgeSite.state.progress >= 3;
        pos vec3(0.15, 0.86, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };{
      name bridgeProgressD;
      components [
        model crate;
        visible bridgeSite.state.progress >= 4;
        pos vec3(0.45, 0.58, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          set state.hovered true;
        };
        if worker.state.dragging && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
          log concat ["bridge progress=", fixed (state.progress) 0, " carried=", fixed (worker.state.carried) 0];
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name finishedBridge;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(3.5, 0.4, 0);
      scale vec3(1.2, 1.35, 1.2);
    ];
    systems [
      rotateBy vec3(0, 24, 0);
    ];
  };{
    name worker;
    state [
      boolean dragging false;
      scalar carried 0;
      scalar capacity 2;
    ];
    components [
      draggable dragging dragging;
      model worker;
      pos vec3(-0.15, 0.25, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.62, 0.62, 0.62);
    ];
    events [
      pick dragStart {
        set bridgeSite.state.hovered false;
      };
      follow dragMove {
        moveTo pointer;
      };
      drop dragEnd {
        set bridgeSite.state.hovered false;
      };
    ];
  };{
    name workerCarryA;
    components [
      model crate;
      visible worker.state.carried >= 1;
      pos vec3((0.02 + worker.pos.x), (1.02 + worker.pos.y), (0.2 + worker.pos.z));
      scale vec3(0.24, 0.24, 0.24);
    ];
  };{
    name workerCarryB;
    components [
      model crate;
      visible worker.state.carried >= 2;
      pos vec3((-0.22 + worker.pos.x), (1.22 + worker.pos.y), (0.08 + worker.pos.z));
      scale vec3(0.2, 0.2, 0.2);
    ];
  };];
};
`.trim(),
  },
  twinBuildPadsPrototype: {
    title: "Twin build pads prototype",
    src: `
config {
  background "#dbe8f2";
  view isometric;
  camera follow worker bounds x -4.5 5.5 z -3.5 3.5;
};

models [worker "./orb.glb", crate "./pedestal.glb"];

entity {
  children [{
    name depot;
    state [
      scalar stock 5;
    ];
    components [
      model crate;
      pos vec3(-5.4, 0, 0);
      scale vec3(1.7, 1.15, 1.7);
    ];
    children [{
      name depotStackA;
      components [
        model crate;
        visible depot.state.stock >= 1;
        pos vec3(-0.2, 0.62, 0);
        scale vec3(0.38, 0.38, 0.38);
      ];
    };{
      name depotStackB;
      components [
        model crate;
        visible depot.state.stock >= 2;
        pos vec3(0.28, 0.9, 0);
        scale vec3(0.32, 0.32, 0.32);
      ];
    };{
      name depotStackC;
      components [
        model crate;
        visible depot.state.stock >= 3;
        pos vec3(-0.42, 0.94, 0);
        scale vec3(0.32, 0.32, 0.32);
      ];
    };{
      name depotStackD;
      components [
        model crate;
        visible depot.state.stock >= 4;
        pos vec3(0.12, 1.18, 0);
        scale vec3(0.26, 0.26, 0.26);
      ];
    };{
      name depotStackE;
      components [
        model crate;
        visible depot.state.stock >= 5;
        pos vec3(-0.18, 1.2, 0.3);
        scale vec3(0.24, 0.24, 0.24);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
          log concat ["depot collect carried=", fixed (worker.state.carried) 0, " stock=", fixed (state.stock) 0];
        };
      };
    ];
  };{
    name northSite;
    state [
      scalar progress 0;
      scalar goal 2;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      pos vec3(3.6, 0, -2.1);
      scale vec3(1.65, 0.5, 1.65);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set northReward.state.revealed true;
        set southSite.state.revealed true;
      };
    ];
    children [{
      name northGlow;
      components [
        model crate;
        visible northSite.state.hovered && !northSite.state.complete;
        pos vec3(0, 0.08, 0);
        scale vec3(1.9, 0.62, 1.9);
      ];
    };{
      name northProgressA;
      components [
        model crate;
        visible northSite.state.progress >= 1;
        pos vec3(-0.28, 0.58, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };{
      name northProgressB;
      components [
        model crate;
        visible northSite.state.progress >= 2;
        pos vec3(0.18, 0.86, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          set state.hovered true;
        };
        if worker.state.dragging && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
          log concat ["north progress=", fixed (state.progress) 0, " carried=", fixed (worker.state.carried) 0];
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name southSite;
    state [
      boolean revealed false;
      scalar progress 0;
      scalar goal 3;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      visible state.revealed;
      droppable;
      model crate;
      pos vec3(4.2, 0, 2.2);
      scale vec3(1.75, 0.52, 1.75);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set southReward.state.revealed true;
      };
    ];
    children [{
      name southGlow;
      components [
        model crate;
        visible southSite.state.hovered && !southSite.state.complete;
        pos vec3(0, 0.08, 0);
        scale vec3(2.0, 0.64, 2.0);
      ];
    };{
      name southProgressA;
      components [
        model crate;
        visible southSite.state.progress >= 1;
        pos vec3(-0.35, 0.56, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };{
      name southProgressB;
      components [
        model crate;
        visible southSite.state.progress >= 2;
        pos vec3(0.0, 0.84, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };{
      name southProgressC;
      components [
        model crate;
        visible southSite.state.progress >= 3;
        pos vec3(0.35, 0.56, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          set state.hovered true;
        };
        if worker.state.dragging && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
          log concat ["south progress=", fixed (state.progress) 0, " carried=", fixed (worker.state.carried) 0];
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name northReward;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(6.2, 0.35, -2.9);
      scale vec3(1.05, 1.2, 1.05);
    ];
    systems [
      rotateBy vec3(0, 20, 0);
    ];
  };{
    name southReward;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(6.45, 0.35, 3.0);
      scale vec3(1.1, 1.28, 1.1);
    ];
    systems [
      rotateBy vec3(0, 24, 0);
    ];
  };{
    name worker;
    state [
      boolean dragging false;
      scalar carried 0;
      scalar capacity 2;
    ];
    components [
      draggable dragging dragging;
      model worker;
      pos vec3(-3.4, 0.25, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.62, 0.62, 0.62);
    ];
    events [
      pick dragStart {
        set northSite.state.hovered false;
        set southSite.state.hovered false;
      };
      follow dragMove {
        moveTo pointer;
      };
      drop dragEnd {
        set northSite.state.hovered false;
        set southSite.state.hovered false;
      };
    ];
  };{
    name workerCarryA;
    components [
      model crate;
      visible worker.state.carried >= 1;
      pos vec3((-0.02 + worker.pos.x), (1.04 + worker.pos.y), (0.22 + worker.pos.z));
      scale vec3(0.24, 0.24, 0.24);
    ];
  };{
    name workerCarryB;
    components [
      model crate;
      visible worker.state.carried >= 2;
      pos vec3((-0.25 + worker.pos.x), (1.24 + worker.pos.y), (0.06 + worker.pos.z));
      scale vec3(0.2, 0.2, 0.2);
    ];
  };];
};
`.trim(),
  },
  campExpansionPrototype: {
    title: "Camp expansion prototype",
    src: `
config {
  background "#d7e6f1";
  view isometric;
  camera follow worker bounds x -5.8 12.8 z -4.2 4.6;
};

models [worker "./orb.glb", crate "./pedestal.glb"];
tutorials [{
  name swipePrompt;
  initialDelay 0;
  repeatDelay 2.4;
  anchor joystick;
  visible !worker.state.dragging;
}];

entity {
  children [{
    name supplyDepot;
    state [
      scalar stock 6;
    ];
    components [
      model crate;
      pos vec3(-5.2, 0, 0);
      scale vec3(1.8, 1.2, 1.8);
    ];
    children [{
      name supplyStackA;
      components [
        model crate;
        visible supplyDepot.state.stock >= 1;
        pos vec3(-0.2, 0.62, 0);
        scale vec3(0.38, 0.38, 0.38);
      ];
    };{
      name supplyStackB;
      components [
        model crate;
        visible supplyDepot.state.stock >= 2;
        pos vec3(0.28, 0.9, 0);
        scale vec3(0.32, 0.32, 0.32);
      ];
    };{
      name supplyStackC;
      components [
        model crate;
        visible supplyDepot.state.stock >= 3;
        pos vec3(-0.42, 0.94, 0);
        scale vec3(0.32, 0.32, 0.32);
      ];
    };{
      name supplyStackD;
      components [
        model crate;
        visible supplyDepot.state.stock >= 4;
        pos vec3(0.12, 1.18, 0);
        scale vec3(0.26, 0.26, 0.26);
      ];
    };{
      name supplyStackE;
      components [
        model crate;
        visible supplyDepot.state.stock >= 5;
        pos vec3(-0.18, 1.2, 0.3);
        scale vec3(0.24, 0.24, 0.24);
      ];
    };{
      name supplyStackF;
      components [
        model crate;
        visible supplyDepot.state.stock >= 6;
        pos vec3(0.18, 1.34, -0.2);
        scale vec3(0.22, 0.22, 0.22);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
        };
      };
    ];
  };{
    name lumberCamp;
    state [
      boolean unlocked true;
      scalar progress 0;
      scalar goal 2;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      pos vec3(-0.8, 0, -2.1);
      scale vec3(1.7, 0.52, 1.7);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set lumberReward.state.revealed true;
        set sawmillSite.state.unlocked true;
      };
    ];
    children [{
      name lumberGlow;
      components [
        model crate;
        visible lumberCamp.state.hovered && !lumberCamp.state.complete;
        pos vec3(0, 0.08, 0);
        scale vec3(1.95, 0.64, 1.95);
      ];
    };{
      name lumberProgressA;
      components [
        model crate;
        visible lumberCamp.state.progress >= 1;
        pos vec3(-0.28, 0.58, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };{
      name lumberProgressB;
      components [
        model crate;
        visible lumberCamp.state.progress >= 2;
        pos vec3(0.18, 0.84, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging {
          set state.hovered true;
        };
        if worker.state.dragging && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name sawmillSite;
    state [
      boolean unlocked false;
      scalar progress 0;
      scalar goal 2;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      visible state.unlocked;
      pos vec3(3.1, 0, 0);
      scale vec3(1.8, 0.54, 1.8);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set sawmillReward.state.revealed true;
        set furnaceSite.state.unlocked true;
      };
    ];
    children [{
      name sawmillGlow;
      components [
        model crate;
        visible sawmillSite.state.unlocked && sawmillSite.state.hovered && !sawmillSite.state.complete;
        pos vec3(0, 0.08, 0);
        scale vec3(2.02, 0.66, 2.02);
      ];
    };{
      name sawmillProgressA;
      components [
        model crate;
        visible sawmillSite.state.progress >= 1;
        pos vec3(-0.3, 0.56, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };{
      name sawmillProgressB;
      components [
        model crate;
        visible sawmillSite.state.progress >= 2;
        pos vec3(0.22, 0.84, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging && state.unlocked {
          set state.hovered true;
        };
        if worker.state.dragging && state.unlocked && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name furnaceSite;
    state [
      boolean unlocked false;
      scalar progress 0;
      scalar goal 2;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      visible state.unlocked;
      pos vec3(6.4, 0, 2.1);
      scale vec3(1.9, 0.56, 1.9);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set furnaceReward.state.revealed true;
        set coalDepot.state.unlocked true;
        set radioTowerSite.state.unlocked true;
      };
    ];
    children [{
      name furnaceGlow;
      components [
        model crate;
        visible furnaceSite.state.unlocked && furnaceSite.state.hovered && !furnaceSite.state.complete;
        pos vec3(0, 0.08, 0);
        scale vec3(2.15, 0.68, 2.15);
      ];
    };{
      name furnaceProgressA;
      components [
        model crate;
        visible furnaceSite.state.progress >= 1;
        pos vec3(-0.35, 0.56, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };{
      name furnaceProgressB;
      components [
        model crate;
        visible furnaceSite.state.progress >= 2;
        pos vec3(0.18, 0.86, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging && state.unlocked {
          set state.hovered true;
        };
        if worker.state.dragging && state.unlocked && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name coalDepot;
    state [
      boolean unlocked false;
      scalar stock 3;
    ];
    components [
      model crate;
      visible state.unlocked;
      pos vec3(9.1, 0, -1.4);
      scale vec3(1.78, 1.18, 1.78);
    ];
    children [{
      name coalStackA;
      components [
        model crate;
        visible coalDepot.state.unlocked && coalDepot.state.stock >= 1;
        pos vec3(-0.18, 0.62, 0);
        scale vec3(0.34, 0.34, 0.34);
      ];
    };{
      name coalStackB;
      components [
        model crate;
        visible coalDepot.state.unlocked && coalDepot.state.stock >= 2;
        pos vec3(0.24, 0.9, 0);
        scale vec3(0.3, 0.3, 0.3);
      ];
    };{
      name coalStackC;
      components [
        model crate;
        visible coalDepot.state.unlocked && coalDepot.state.stock >= 3;
        pos vec3(-0.34, 0.96, 0.1);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging && state.unlocked {
          if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
        };
      };
    ];
  };{
    name radioTowerSite;
    state [
      boolean unlocked false;
      scalar progress 0;
      scalar goal 3;
      boolean complete false;
      boolean hovered false;
    ];
    components [
      droppable;
      model crate;
      visible state.unlocked;
      pos vec3(11.8, 0, 1.2);
      scale vec3(2.05, 0.58, 2.05);
    ];
    systems [
      if !state.complete && state.progress >= state.goal {
        set state.complete true;
      };
      if state.complete {
        set radioReward.state.revealed true;
      };
    ];
    children [{
      name radioTowerGlow;
      components [
        model crate;
        visible radioTowerSite.state.unlocked && radioTowerSite.state.hovered && !radioTowerSite.state.complete;
        pos vec3(0, 0.08, 0);
        scale vec3(2.32, 0.72, 2.32);
      ];
    };{
      name radioProgressA;
      components [
        model crate;
        visible radioTowerSite.state.progress >= 1;
        pos vec3(-0.42, 0.58, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };{
      name radioProgressB;
      components [
        model crate;
        visible radioTowerSite.state.progress >= 2;
        pos vec3(0, 0.86, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };{
      name radioProgressC;
      components [
        model crate;
        visible radioTowerSite.state.progress >= 3;
        pos vec3(0.38, 0.58, 0);
        scale vec3(0.28, 0.28, 0.28);
      ];
    };];
    systems [
      while overlapping worker {
        if worker.state.dragging && state.unlocked {
          set state.hovered true;
        };
        if worker.state.dragging && state.unlocked && !state.complete {
          if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
        };
      };
    ];
    events [
      workerExit exit worker {
        set state.hovered false;
      };
    ];
  };{
    name lumberReward;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(0.7, 0.34, -3.15);
      scale vec3(1.02, 1.16, 1.02);
    ];
    systems [
      rotateBy vec3(0, 18, 0);
    ];
  };{
    name sawmillReward;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(4.5, 0.34, -1.05);
      scale vec3(1.04, 1.18, 1.04);
    ];
    systems [
      rotateBy vec3(0, 22, 0);
    ];
  };{
    name furnaceReward;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(7.65, 0.34, 3.15);
      scale vec3(1.08, 1.22, 1.08);
    ];
    systems [
      rotateBy vec3(0, 26, 0);
    ];
  };{
    name radioReward;
    state [
      boolean revealed false;
    ];
    components [
      visible state.revealed;
      model crate;
      pos vec3(13.35, 0.34, 2.85);
      scale vec3(1.14, 1.28, 1.14);
    ];
    systems [
      rotateBy vec3(0, 30, 0);
    ];
  };{
    name worker;
    state [
      boolean dragging false;
      scalar carried 0;
      scalar capacity 2;
    ];
    components [
      joystick speed 3.8 moving dragging;
      model worker;
      pos vec3(-3.2, 0.25, 0);
      rotate vec3(0, 180, 0);
      scale vec3(0.62, 0.62, 0.62);
    ];
    children [{
      name workerCarryA;
      components [
        model crate;
        visible worker.state.carried >= 1;
        pos vec3(-0.02, 1.04, 0.22);
        scale vec3(0.24, 0.24, 0.24);
      ];
    };{
      name workerCarryB;
      components [
        model crate;
        visible worker.state.carried >= 2;
        pos vec3(-0.25, 1.24, 0.06);
        scale vec3(0.2, 0.2, 0.2);
      ];
    };];
  };];
};
`.trim(),
  },
  forestRingPrototype: {
    title: "Forest ring prototype",
    src: `
config {
  background "#d7e6f1";
  view isometric;
  camera follow worker bounds x -7 7 z -7 7;
  debug [
    inspector;
    overlapsVerbose;
    overlaps;
  ];
};

models [
  worker "./whiteout-worker.gltf",
  workerClips "./whiteout-worker-clips.glb",
  tree "./whiteout-tree.gltf",
  treeStump "./whiteout-tree-stump.gltf",
  camp "./whiteout-camp.gltf",
  lumber "./whiteout-lumber.gltf"
];
prefabs [{
  name woodBundle;
  components [
    model lumber;
    rotate vec3(0, 24, 0);
    scale vec3(0.3, 0.3, 0.3);
  ];
};{
  name bareStump;
  components [
    model treeStump;
    rotate vec3(0, 14, 0);
  ];
};{
  name treeNode;
  state [
    scalar stock 1;
    scalar regrowDelay 3.5;
    scalar regrowTimer 0;
    boolean depleted false;
    scalar pickupTimer 0;
  ];
  components [
    model tree;
    visible !state.depleted;
    pos vec3(0, 0.1, 0);
    scale 0.52;
  ];
  visuals [
    if state.depleted {
      render prefab bareStump with [
        pos vec3(0, 0.16, 0);
        scale vec3(0.5, 0.42, 0.5);
      ];
    };
    if state.pickupTimer > 0 {
      repeat count 3 as index {
        render prefab woodBundle with [
          pos vec3(
            (((index - 1) * 0.24) + ((0.7 - state.pickupTimer) * (index - 1) * 0.18)),
            (0.5 + ((0.7 - state.pickupTimer) * (1.35 + (index * 0.14)))),
            (0.08 - (index * 0.06))
          );
          rotate vec3(0, ((120 * index) + (180 - (state.pickupTimer * 220))), 26);
          scale (0.56 - (state.pickupTimer * 0.22) - (index * 0.04));
        ];
      };
    };
  ];
  systems [
    if state.stock <= 0 && !state.depleted {
      set state.depleted true;
      set state.regrowTimer state.regrowDelay;
    };
    if state.depleted && state.regrowTimer > 0 {
      set state.regrowTimer (state.regrowTimer - dt);
    };
    if state.pickupTimer > 0 {
      set state.pickupTimer (state.pickupTimer - dt);
    };
    if state.depleted && state.regrowTimer <= 0 {
      set state.stock 1;
      set state.depleted false;
      set state.regrowTimer 0;
    };
    while overlapping worker {
      if worker.state.carried < worker.state.capacity && state.stock > 0 {
        set state.stock 0;
        set worker.state.carried (worker.state.carried + 1);
        set state.pickupTimer 0.7;
      };
    };
  ];
};];

tutorials [{
  name swipePrompt;
  initialDelay 0;
  repeatDelay 2.4;
  anchor joystick;
  visible !worker.state.dragging;
}];

entity {
  children [{
    name campBase;
    state [
      scalar progress 0;
      scalar goal 999;
      boolean complete false;
      boolean hovered false;
    ];
  components [
    droppable;
    model camp;
    pos vec3(0, 0, 0);
    rotate vec3(0, 42, 0);
    scale vec3(0.64, 0.64, 0.64);
  ];
  visuals [
    repeat count 6 as index {
      if index < state.progress {
        render prefab woodBundle with [
          pos vec3((0.86 + (index * 0.08)), (0.26 + (index * 0.11)), (0.56 + (index * 0.05)));
          rotate vec3(0, (18 + (index * 7)), 0);
          scale (0.42 - (index * 0.022));
        ];
      };
    };
  ];
  systems [
    if !state.complete && state.progress >= state.goal {
      set state.complete true;
    };
    if state.progress >= 3 {
      set worker.state.harvestAmount 2;
      set worker.state.capacity 3;
    };
    if state.progress >= 8 {
      set worker.state.harvestAmount 3;
      set worker.state.capacity 4;
    };
    while overlapping worker {
      if worker.state.carried > 0 && state.progress < state.goal {
        set state.progress (state.progress + 1);
        set worker.state.carried (worker.state.carried - 1);
      };
      };
    ];
  };{
    name grove;
    spawns [
      spawn treeNode ring center vec3(0, 0, 0) radius 4.6 count 9 startAngle 20;
      spawn treeNode ring center vec3(0, 0, 0) radius 7.4 count 12 startAngle 6;
    ];
  };{
    name worker;
    state [
      string animation "Idle_Loop";
      boolean dragging false;
      scalar carried 0;
      scalar capacity 2;
      scalar harvestAmount 1;
    ];
  components [
    joystick speed 3.8 moving dragging;
    model worker;
    animate state.animation from workerClips fade 0.18;
    pos vec3(0.42, 0, 1.18);
    rotate vec3(0, 180, 0);
    scale vec3(0.72, 0.72, 0.72);
  ];
  visuals [
    repeat count state.carried as index {
      render prefab woodBundle with [
        pos vec3((0.26 - (index * 0.05)), (1.02 + (index * 0.16)), (-0.12 - (index * 0.12)));
        rotate vec3(0, (90 + (index * 10)), 18);
        scale (0.46 - (index * 0.03));
      ];
    };
  ];
  systems [
    if state.dragging {
      set state.animation "Jog_Fwd_Loop";
    } else {
      set state.animation "Idle_Loop";
    };
  ];
  };];
};
`.trim(),
  },
  pixelViewPrototype: {
    title: "Pixel View prototype",
    src: buildPixelViewPrototype(),
  },
} as const;

export default templates;
