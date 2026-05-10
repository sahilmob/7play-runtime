const templates = {
  firstGame: {
    title: "Create your first game",
    src: `
config {
  background "#5ba675";
};

entity {
  name root;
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
  name root;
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
  name root;
  children [{
    name drawnLabel;
    components [
      text "I'm being drawn!";
      pos 20 20;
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
  name root;
  children [{
    name bran;
    components [
      sprite bean;
      pos 100 100;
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
  components: {
    title: "Components",
    src: `
entity {
  name root;
  children [{
    name player;
    components [
      sprite bean;
      pos 100 100;
      rotate 0;
      dir 0 0;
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
  name root;
  children [{
    name beanShape;
    components [
      sprite bean;
      pos 10 10;
    ];
  };{
    name rectShape;
    components [
      rect 60 60;
      pos 110 10;
      outline 4;
      rgbColor 109 128 250;
    ];
  };{
    name textHi;
    components [
      text "hi!";
      pos 310 10;
    ];
  };{
    name circleShape;
    components [
      circle 30;
      pos 210 10;
      outline 4;
      anchor topleft;
      opacity 0.5;
    ];
  };{
    name polyShape;
    components [
      pos 410 10;
      outline 4;
      hexColor "#d46eb3";
      polygon [5 0, 50 5, 50 50, 0 20];;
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
  name root;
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
      set controller music.paused !controller music.paused;
    };
    volumeUp keyPressRepeat up {
      set controller music.volume (controller music.volume + 0.1);
    };
    volumeDown keyPressRepeat down {
      set controller music.volume (controller music.volume - 0.1);
    };
    speedDown keyPressRepeat left {
      set controller music.speed (controller music.speed - 0.1);
    };
    speedUp keyPressRepeat right {
      set controller music.speed (controller music.speed + 0.1);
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
      if controller music.duration() > 0 {
        drawRect 0 (height - 16) ((controller music.time() / controller music.duration()) * width) 16;
      };
      drawText concat [
        if controller music.paused "Paused" "Playing",
        "\\nTime: ", fixed (controller music.time()) 2,
        "\\nVolume: ", fixed (controller music.volume) 2,
        "\\nSpeed: ", fixed (controller music.speed) 2,
        "\\n\\n[space] play/pause",
        "\\n[up/down] volume",
        "\\n[left/right] speed",
        "\\n[a...k] piano"
      ] 10 10 size 18;
    };
  ];
  children [{
    name bag;
    components [
      sprite bag;
      pos (width / 2) (height / 2);
      anchor center;
      rotate 0;
      scale 2;
    ];
    events [
      bagRotate update {
        if !controller music.paused {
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
