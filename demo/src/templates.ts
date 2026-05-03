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
                args: ["Space key press!"],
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
};
