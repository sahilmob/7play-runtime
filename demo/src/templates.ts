export default {
  firstGame: {
    title: "Create your first game",
    src: {
      root: {
        background: "#5ba675",
      },

      systems: [
        {
          type: "debug-log",
          args: ["Hello world"],
        },
      ],
    },
  },
  addGameObjects: {
    title: "Add game objects",
    src: {
      entities: [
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
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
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
  },
  events: {
    title: "Events",
    src: {
      entities: [],
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
        },
      ],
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
  },

  objectEvents: {
    title: "Object Events",
    src: {
      entities: [
        {
          id: "12344",
          name: "bran",
          components: [
            {
              spriteId: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
              type: "sprite",
            },
            {
              x: 100,
              y: 100,
              type: "pos",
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
