const templates = {
  firstGame: {
    title: "Create your first game",
    src: `
config {
  background "#5ba675";
};

entity {
  systems [
    log "Hello world";
  ];
};
`.trim(),
  },
  addGameObjects: {
    title: "Add game objects",
    src: `
entity {
  children [{
    name beanObject;
    components [
      sprite bean;
    ];
  };];
};

sprites [bean "/src/assets/sprites/bean.png"];
`.trim(),
  },
  events: {
    title: "Events",
    src: `
entity {
  children [{
    name drawnLabel;
    components [
      text "I'm being drawn!";
      pos vec2(20, 20);
    ];
  };];
  events [
    pulse update {
      log "This will show all the time!";
    };
    jump keyPress space {
      event pulse.cancel();
      log "Space key pressed!";
    };
  ];
};
`.trim(),
  },
  objectEvents: {
    title: "Object Events",
    src: `
entity {
  children [{
    name bran;
    components [
      sprite bean;
      pos vec2(100, 100);
      anchor center;
    ];
    events [
      tick update {
        log "Hi";
      };
      explode keyPress space {
        kaboom bran.pos;
        entity bran.destroy();
      };
    ];
  };];
};

sprites [bean "/src/assets/sprites/bean.png"];
`.trim(),
  },
  dragPlacePrototype: {
    title: "Drag and place prototype",
    src: `
config {
  background "#efe5c9";
};

entity {
  children [{
    name dropZone;
    components [
      goalZone;
      rect 120 120;
      pos vec2(420, 220);
      outline 6 color "#6b4f2a" opacity 1;
      rgbColor 226 209 164;
    ];
  };{
    name token;
    state [
      boolean placed false;
    ];
    components [
      draggable;
      sprite bean;
      pos vec2(140, 220);
      anchor center;
      scale 2;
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
  };];
};

sprites [bean "/src/assets/sprites/bean.png"];
`.trim(),
  },
  sortIntoSlotPrototype: {
    title: "Sort into slot (enter/exit + droppable + goalZone)",
    src: `
config {
  background "#f1ead9";
};

entity {
  children [{
    name previewSlot;
    state [
      boolean hovered false;
    ];
    components [
      droppable;
      rect 110 110;
      pos vec2(300, 220);
      outline 6 color "#5f6f52" opacity 1;
      rgbColor 190 210 181;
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
      visible previewSlot.state.hovered;
      rect 132 132;
      pos vec2(289, 209);
      outline 6 color "#7aa36f" opacity 1;
      rgbColor 214 232 200;
      opacity 0.8;
    ];
  };{
    name goalSlot;
    state [
      boolean hovered false;
    ];
    components [
      goalZone;
      rect 110 110;
      pos vec2(470, 220);
      outline 6 color "#9b6b2f" opacity 1;
      rgbColor 230 204 157;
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
      visible goalSlot.state.hovered;
      rect 132 132;
      pos vec2(459, 209);
      outline 6 color "#d9983c" opacity 1;
      rgbColor 244 220 176;
      opacity 0.85;
    ];
  };{
    name token;
    state [
      boolean dragging false;
      boolean placed false;
    ];
    components [
      draggable;
      sprite bean;
      pos vec2(130, 220);
      anchor center;
      scale 2;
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

sprites [bean "/src/assets/sprites/bean.png"];
`.trim(),
  },
  components: {
    title: "Components",
    src: `
entity {
  children [{
    name player;
    components [
      sprite bean;
      pos vec2(100, 100);
      rotate 0;
      dir vec2(0, 0);
      speed 200;
      anchor center;
    ];
    systems [
      arrowKeysMovement player.speed;
      spin 90;
    ];
  };];
};

sprites [bean "/src/assets/sprites/bean.png"];
`.trim(),
  },
  renderComponents: {
    title: "Render Components",
    src: `
config {
  background "#873e84";
};

entity {
  children [{
    name beanShape;
    components [
      sprite bean;
      pos vec2(10, 10);
    ];
  };{
    name rectShape;
    components [
      rect 60 60;
      pos vec2(110, 10);
      outline 4;
      rgbColor 109 128 250;
    ];
  };{
    name textHi;
    components [
      text "hi!";
      pos vec2(310, 10);
    ];
  };{
    name circleShape;
    components [
      circle 30;
      pos vec2(210, 10);
      outline 4;
      anchor topleft;
      opacity 0.5;
    ];
  };{
    name polyShape;
    components [
      pos vec2(410, 10);
      outline 4;
      hexColor "#d46eb3";
      polygon [vec2(5, 0), vec2(50, 5), vec2(50, 50), vec2(0, 20)];;
    ];
  };];
};

sprites [bean "/src/assets/sprites/bean.png"];
`.trim(),
  },
  audioPlaying: {
    title: "Audio Playing",
    src: `
config {
  background "#5ba675";
};

entity {
  systems [
    setVolume 0.5;
    music soundController OtherworldlyFoe loop paused volume 1 speed 1;
  ];
  events [
    playBellEnter keyPress enter {
      playSoundOnce bell volume 1 speed 1;
    };
    playBellTouch touchStart {
      playSoundOnce bell volume 1 speed 1;
    };
    toggleMusic keyPress space {
      set music.paused !music.paused;
    };
    volumeUp keyPressRepeat up {
      set music.volume (music.volume + 0.1);
    };
    volumeDown keyPressRepeat down {
      set music.volume (music.volume - 0.1);
    };
    speedDown keyPressRepeat left {
      set music.speed (music.speed - 0.1);
    };
    speedUp keyPressRepeat right {
      set music.speed (music.speed + 0.1);
    };
    seekMusic keyPress m {
      controller music.seek(4.24);
    };
    playBellA keyPress a {
      playSoundOnce bell detune -500;
    };
    playBellW keyPress w {
      playSoundOnce bell detune -400;
    };
    playBellS keyPress s {
      playSoundOnce bell detune -300;
    };
    playBellE keyPress e {
      playSoundOnce bell detune -200;
    };
    playBellD keyPress d {
      playSoundOnce bell detune -100;
    };
    playBellF keyPress f {
      playSoundOnce bell detune 0;
    };
    playBellT keyPress t {
      playSoundOnce bell detune 100;
    };
    playBellG keyPress g {
      playSoundOnce bell detune 200;
    };
    playBellY keyPress y {
      playSoundOnce bell detune 300;
    };
    playBellH keyPress h {
      playSoundOnce bell detune 400;
    };
    playBellU keyPress u {
      playSoundOnce bell detune 500;
    };
    playBellJ keyPress j {
      playSoundOnce bell detune 600;
    };
    playBellK keyPress k {
      playSoundOnce bell detune 700;
    };
    musicProgress draw {
      if music.duration() > 0 {
        drawRect vec2(0, (height - 16)) ((music.time() / music.duration()) * width) 16;
      };
      drawText concat [
        if music.paused "Paused" "Playing",
        "\\nTime: ", fixed (music.time()) 2,
        "\\nVolume: ", fixed (music.volume) 2,
        "\\nSpeed: ", fixed (music.speed) 2,
        "\\n\\n[space] play/pause",
        "\\n[up/down] volume",
        "\\n[left/right] speed",
        "\\n[a...k] piano"
      ] vec2(10, 10) size 18;
    };
  ];
  children [{
    name bag;
    components [
      sprite bag;
      pos vec2((width / 2), (height / 2));
      anchor center;
      rotate 0;
      scale 2;
    ];
    events [
      bagRotate update {
        if !music.paused {
          rotateBy (dt * 100);
        };
      };
    ];
  };];
};

sprites [bag "/src/assets/sprites/bag.png"];
sounds [bell "/src/assets/sound/mark_voice.wav", OtherworldlyFoe "/src/assets/sound/OtherworldlyFoe.mp3"];
`.trim(),
  },
} as const;

export default templates;
