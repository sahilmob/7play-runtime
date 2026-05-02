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
                type: "binding-ref",
                eventId: "3456546",
                path: [
                  {
                    type: "call",
                    name: "cancel",
                  },
                ],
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
                    type: "binding-ref",
                    eventId: "3456546",
                    path: [
                      {
                        type: "call",
                        name: "cancel",
                      },
                    ],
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
                    type: "destroy",
                    args: {
                      type: "binding-ref",
                      entityId: "12344",
                      path: [
                        {
                          type: "call",
                          name: "destroy",
                        },
                      ],
                    },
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
                type: "anchor",
                anchor: "center",
              },
            ],
          },
          {
            id: "enemy",
            name: "enemy",
            components: [
              {
                spriteId: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
                type: "sprite",
              },
              {
                type: "pos",
                pos: {
                  x: 300,
                  y: 100,
                },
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
            speed: 200,
          },
          {
            type: "spin",
            entityId: "player",
            speed: 90,
          },
          {
            type: "constant-velocity",
            entityId: "enemy",
            velocity: {
              type: "scale",
              value: {
                type: "vec2",
                x: -1,
                y: 0,
              },
              by: {
                type: "mul",
                left: 20,
                right: 2,
              },
            },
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
};
