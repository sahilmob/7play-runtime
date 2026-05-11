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
      pos vec3(0, -1, 0);
      scale vec3(2, 2, 2);
    ];
  };{
    name collectible;
    state [
      boolean collected false;
      scalar taps 0;
    ];
    components [
      model orb;
      pos vec3(0, 1, 0);
      rotate vec3(0, 0, 0);
      scale vec3(1, 1, 1);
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
          log "collect";
        };
      };
    ];
  };];
};
`.trim(),
  },
} as const;

export default templates;
