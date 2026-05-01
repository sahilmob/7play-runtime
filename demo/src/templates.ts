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
      root: {
        background: "#5ba675",
      },
      entities: [],
      sprites: [
        {
          id: "50da0bbc-700a-4255-a1a9-ca2349ff9232",
          name: "bean",
          src: "/src/assets/sprites/bean.png",
        },
      ],
      systems: [],
    },
  },
};
