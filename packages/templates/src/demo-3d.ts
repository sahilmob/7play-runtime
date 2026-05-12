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
} as const;

export default templates;
