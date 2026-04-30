import { Schema } from "./schema";
import TBSchema from "typebox/schema";

const schema = {
  root: {
    // const k = kplay.com
    global: false, // required
    background: "red",
    // ...other kplay config
    //
  },
  objects: [
    {
      id: 1,
      name: "obj1",
      events: [
        {
          type: "onKeyPress",
          key: "space",
          callbacks: [
            {
              name: "destroy",
              args: {},
            },
          ],
        },
      ],
      components: [
        // k.add([sprite("bean"), pos(120, 80)])
        {
          type: "sprite",
          name: "alooo",
        },
        { type: "pos", x: 150, y: 300 },
      ],
    },
  ],
  sprites: [{ id: "1", name: "alooo", src: "src" }], // the compiler is responsible for tree-shaking unused assets
  events: [
    {
      event: "onKeyPress",
      key: "space",
      callback: {
        name: "drawText", //k.drawText
        args: {
          text: "Some text",
        },
      },
    },
  ],
};

const CompiledSchema = TBSchema.Compile(Schema);

const config = CompiledSchema.Parse(schema);

console.log({ config });
