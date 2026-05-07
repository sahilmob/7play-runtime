export default {
  firstGame: {
    title: "Create your first game",
    src: {
      gameOptions: {
        background: "#5ba675",
      },
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "debug-log",
            args: ["Hello world"],
          },
        ],
      },
    },
  },
  addGameObjects: {
    title: "Add game objects",
    src: {
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "12344",
            name: "bran",
            components: [
              {
                spriteId: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
                type: "sprite",
              },
            ],
          },
        ],
        systems: [
          {
            type: "debug-log",
            args: [
              {
                type: "binding-ref",
                entityId: "12344",
                path: ["sprite"],
              },
            ],
          },
        ],
      },
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
        },
      ],
    },
  },
  events: {
    title: "Events",
    src: {
      root: {
        id: "root",
        name: "root",
        events: [
          {
            id: "12345",
            type: "onKeyPress",
            key: "space",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  eventId: "3456546",
                  path: [
                    {
                      type: "call",
                      name: "cancel",
                    },
                  ],
                },
                args: [],
              },
              {
                type: "debug-log",
                args: ["Space key pressed!"],
              },
            ],
          },
          {
            id: "3456546",
            type: "onUpdate",
            callbacks: [
              {
                type: "debug-log",
                args: ["This will show all the time!"],
              },
            ],
          },
        ],
      },
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
        },
      ],
    },
  },

  objectEvents: {
    title: "Object Events",
    src: {
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "12344",
            name: "bran",
            components: [
              {
                spriteId: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
                type: "sprite",
              },
              {
                type: "pos",
                pos: {
                  x: 100,
                  y: 100,
                },
              },
              {
                type: "anchor",
                anchor: "center",
              },
            ],
            events: [
              {
                id: "3456546",
                type: "onUpdate",
                callbacks: [
                  {
                    type: "debug-log",
                    args: ["Hi"],
                  },
                ],
              },
              {
                id: "12345",
                type: "onKeyPress",
                key: "space",
                callbacks: [
                  {
                    type: "call",
                    target: {
                      type: "binding-ref",
                      eventId: "3456546",
                      path: [
                        {
                          type: "call",
                          name: "cancel",
                        },
                      ],
                    },
                    args: [],
                  },
                  {
                    type: "kaboom",
                    args: [
                      {
                        type: "binding-ref",
                        entityId: "12344",
                        path: ["pos"],
                      },
                    ],
                  },
                  {
                    type: "call",
                    target: {
                      type: "binding-ref",
                      entityId: "12344",
                      path: [
                        {
                          type: "call",
                          name: "destroy",
                        },
                      ],
                    },
                    args: [],
                  },
                ],
              },
            ],
          },
        ],
      },
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
        },
      ],
    },
  },
  components: {
    title: "Components",
    src: {
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "player",
            name: "player",
            components: [
              {
                spriteId: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
                type: "sprite",
              },
              {
                type: "pos",
                pos: {
                  x: 100,
                  y: 100,
                },
              },
              {
                type: "rotate",
                angle: 0,
              },
              {
                type: "dir",
                dir: {
                  x: 0,
                  y: 0,
                },
              },
              {
                type: "speed",
                speed: 200,
              },
              {
                type: "anchor",
                anchor: "center",
              },
            ],
          },
        ],
        systems: [
          {
            type: "arrow-keys-movement",
            entityId: "player",
            speed: {
              type: "binding-ref",
              entityId: "player",
              path: ["speed"],
            },
          },
          {
            type: "spin",
            entityId: "player",
            speed: 90,
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              entityId: "player",
              path: ["angle"],
            },
            value: 45,
          },
        ],
      },
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
        },
      ],
    },
  },
  renderComponents: {
    title: "Render Components",
    src: {
      gameOptions: {
        background: "#873e84",
      },
      root: {
        id: "root",
        name: "root",

        children: [
          {
            id: "bean",
            name: "bean",
            components: [
              {
                type: "sprite",
                spriteId: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
              },
              {
                type: "pos",
                pos: {
                  x: 10,
                  y: 10,
                },
              },
            ],
          },
          {
            id: "rect-shape",
            name: "rect shape",
            components: [
              {
                type: "rect",
                width: 60,
                height: 60,
              },
              {
                type: "pos",
                pos: {
                  x: 110,
                  y: 10,
                },
              },
              {
                type: "outline",
                width: 4,
              },
              {
                type: "rgb-color",
                r: 109,
                g: 128,
                b: 250,
              },
            ],
          },
          {
            id: "text-hi",
            name: "text hi",
            components: [
              {
                type: "text",
                content: "hi!",
                font: "happy",
                size: 36,
              },
              {
                type: "pos",
                pos: {
                  x: 310,
                  y: 10,
                },
              },
            ],
          },
          {
            id: "circle-shape",
            name: "circle shape",
            components: [
              {
                type: "circle",
                radius: 30,
              },
              {
                type: "pos",
                pos: {
                  x: 210,
                  y: 10,
                },
              },
              {
                type: "outline",
                width: 4,
              },
              {
                type: "anchor",
                anchor: "topleft",
              },
              {
                type: "opacity",
                opacity: 0.5,
              },
            ],
          },
          {
            id: "poly-shape",
            name: "poly shape",
            components: [
              {
                type: "polygon",
                vertices: [
                  {
                    x: 5,
                    y: 0,
                  },
                  {
                    x: 50,
                    y: 5,
                  },
                  {
                    x: 50,
                    y: 50,
                  },
                  {
                    x: 0,
                    y: 20,
                  },
                ],
              },
              {
                type: "pos",
                pos: {
                  x: 410,
                  y: 10,
                },
              },
              {
                type: "outline",
                width: 4,
              },
              {
                type: "hex-color",
                hex: "#d46eb3",
              },
            ],
          },
        ],
      },
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
        },
      ],
      bitmapFonts: [
        {
          id: "font-happy",
          name: "happy",
          src: "/src/assets/fonts/happy.png",
          gridW: 28,
          gridH: 36,
        },
      ],
    },
  },
  audioPlaying: {
    title: "Audio Playing",
    src: {
      gameOptions: {
        backgroundAudio: true,
        background: "#5ba675",
      },
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "set-volume",
            value: 0.5,
          },
          {
            type: "sound-controller",
            id: "music",
            soundId: "otherworldly-foe",
            loop: true,
            paused: true,
            volume: 1,
            speed: 1,
          },
        ],
        events: [
          {
            id: "play-bell-enter",
            type: "onKeyPress",
            key: "enter",
            callbacks: [
              {
                type: "play-sound-once",
                soundId: "bell",
                volume: 1,
                speed: 1,
              },
            ],
          },
          {
            id: "play-bell-touch",
            type: "onTouchStart",
            callbacks: [
              {
                type: "play-sound-once",
                soundId: "bell",
                volume: 1,
                speed: 1,
              },
            ],
          },
          {
            id: "toggle-music",
            type: "onKeyPress",
            key: "space",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: ["paused"],
                },
                value: {
                  type: "not",
                  value: {
                    type: "binding-ref",
                    soundControllerId: "music",
                    path: ["paused"],
                  },
                },
              },
            ],
          },
          {
            id: "music-volume-up",
            type: "onKeyPressRepeat",
            key: "up",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: ["volume"],
                },
                value: {
                  type: "add",
                  left: {
                    type: "binding-ref",
                    soundControllerId: "music",
                    path: ["volume"],
                  },
                  right: 0.1,
                },
              },
            ],
          },
          {
            id: "music-volume-down",
            type: "onKeyPressRepeat",
            key: "down",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: ["volume"],
                },
                value: {
                  type: "sub",
                  left: {
                    type: "binding-ref",
                    soundControllerId: "music",
                    path: ["volume"],
                  },
                  right: 0.1,
                },
              },
            ],
          },
          {
            id: "music-speed-down",
            type: "onKeyPressRepeat",
            key: "left",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: ["speed"],
                },
                value: {
                  type: "sub",
                  left: {
                    type: "binding-ref",
                    soundControllerId: "music",
                    path: ["speed"],
                  },
                  right: 0.1,
                },
              },
            ],
          },
          {
            id: "music-speed-up",
            type: "onKeyPressRepeat",
            key: "right",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: ["speed"],
                },
                value: {
                  type: "add",
                  left: {
                    type: "binding-ref",
                    soundControllerId: "music",
                    path: ["speed"],
                  },
                  right: 0.1,
                },
              },
            ],
          },
          {
            id: "music-seek",
            type: "onKeyPress",
            key: "m",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: [
                    {
                      type: "call",
                      name: "seek",
                    },
                  ],
                },
                args: [4.24],
              },
            ],
          },
          {
            id: "piano-a",
            type: "onKeyPress",
            key: "a",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: -500 }],
          },
          {
            id: "piano-w",
            type: "onKeyPress",
            key: "w",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: -400 }],
          },
          {
            id: "piano-s",
            type: "onKeyPress",
            key: "s",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: -300 }],
          },
          {
            id: "piano-e",
            type: "onKeyPress",
            key: "e",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: -200 }],
          },
          {
            id: "piano-d",
            type: "onKeyPress",
            key: "d",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: -100 }],
          },
          {
            id: "piano-f",
            type: "onKeyPress",
            key: "f",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 0 }],
          },
          {
            id: "piano-t",
            type: "onKeyPress",
            key: "t",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 100 }],
          },
          {
            id: "piano-g",
            type: "onKeyPress",
            key: "g",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 200 }],
          },
          {
            id: "piano-y",
            type: "onKeyPress",
            key: "y",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 300 }],
          },
          {
            id: "piano-h",
            type: "onKeyPress",
            key: "h",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 400 }],
          },
          {
            id: "piano-u",
            type: "onKeyPress",
            key: "u",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 500 }],
          },
          {
            id: "piano-j",
            type: "onKeyPress",
            key: "j",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 600 }],
          },
          {
            id: "piano-k",
            type: "onKeyPress",
            key: "k",
            callbacks: [{ type: "play-sound-once", soundId: "bell", detune: 700 }],
          },
          {
            id: "music-progress",
            type: "onDraw",
            callbacks: [
              {
                type: "if",
                condition: {
                  type: "gt",
                  left: {
                    type: "call",
                    target: {
                      type: "binding-ref",
                      soundControllerId: "music",
                      path: [{ type: "call", name: "duration" }],
                    },
                    args: [],
                  },
                  right: 0,
                },
                then: [
                  {
                    type: "draw-rect",
                    pos: {
                      type: "vec2",
                      x: 0,
                      y: {
                        type: "sub",
                        left: { type: "height" },
                        right: 16,
                      },
                    },
                    width: {
                      type: "mul",
                      left: {
                        type: "div",
                        left: {
                          type: "call",
                          target: {
                            type: "binding-ref",
                            soundControllerId: "music",
                            path: [{ type: "call", name: "time" }],
                          },
                          args: [],
                        },
                        right: {
                          type: "call",
                          target: {
                            type: "binding-ref",
                            soundControllerId: "music",
                            path: [{ type: "call", name: "duration" }],
                          },
                          args: [],
                        },
                      },
                      right: { type: "width" },
                    },
                    height: 16,
                  },
                ],
              },
            ],
          },
          {
            id: "label-update",
            type: "onUpdate",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  entityId: "audio-label",
                  path: ["text"],
                },
                value: {
                  type: "concat",
                  parts: [
                    {
                      type: "if",
                      condition: {
                        type: "binding-ref",
                        soundControllerId: "music",
                        path: ["paused"],
                      },
                      then: "Paused",
                      else: "Playing",
                    },
                    "\nTime: ",
                    {
                      type: "fixed",
                      value: {
                        type: "call",
                        target: {
                          type: "binding-ref",
                          soundControllerId: "music",
                          path: [{ type: "call", name: "time" }],
                        },
                        args: [],
                      },
                      digits: 2,
                    },
                    "\nVolume: ",
                    {
                      type: "fixed",
                      value: {
                        type: "binding-ref",
                        soundControllerId: "music",
                        path: ["volume"],
                      },
                      digits: 2,
                    },
                    "\nSpeed: ",
                    {
                      type: "fixed",
                      value: {
                        type: "binding-ref",
                        soundControllerId: "music",
                        path: ["speed"],
                      },
                      digits: 2,
                    },
                    "\n\n\\[space] play/pause\n\\[up/down] volume\n\\[left/right] speed\n\\[a...k] piano",
                  ],
                },
              },
            ],
          },
        ],
        children: [
          {
            id: "audio-label",
            name: "audio label",
            components: [
              {
                type: "text",
              },
              {
                type: "pos",
                pos: {
                  x: 10,
                  y: 10,
                },
              },
            ],
          },
          {
            id: "bag",
            name: "bag",
            components: [
              {
                type: "sprite",
                spriteId: "bag-sprite",
              },
              {
                type: "pos",
                pos: {
                  type: "center",
                },
              },
              {
                type: "anchor",
                anchor: "center",
              },
              {
                type: "rotate",
                angle: 0,
              },
              {
                type: "scale",
                scale: 2,
              },
            ],
            events: [
              {
                id: "bag-rotate",
                type: "onUpdate",
                callbacks: [
                  {
                    type: "if",
                    condition: {
                      type: "not",
                      value: {
                        type: "binding-ref",
                        soundControllerId: "music",
                        path: ["paused"],
                      },
                    },
                    then: [
                      {
                        type: "set",
                        target: {
                          type: "binding-ref",
                          entityId: "bag",
                          path: ["angle"],
                        },
                        value: {
                          type: "add",
                          left: {
                            type: "binding-ref",
                            entityId: "bag",
                            path: ["angle"],
                          },
                          right: {
                            type: "mul",
                            left: { type: "dt" },
                            right: 100,
                          },
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      sounds: [
        {
          id: "bell",
          name: "bell",
          src: "/src/assets/sound/mark_voice.wav",
        },
        {
          id: "otherworldly-foe",
          name: "OtherworldlyFoe",
          src: "/src/assets/sound/OtherworldlyFoe.mp3",
        },
      ],
      sprites: [
        {
          id: "bag-sprite",
          name: "bag",
          src: "/src/assets/sprites/bag.png",
        },
      ],
    },
  },
};
